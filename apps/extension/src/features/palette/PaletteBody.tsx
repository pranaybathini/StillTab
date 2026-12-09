import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { palette } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { useLinks } from '@/shared/quicklinks/useLinks'
import { useWorkspace } from '@/state/store'
import { useResolvedAppearance } from '@/state/selectors'
import { useProfileActions } from '@/features/profiles/useProfileActions'
import { useWidgetCatalogue } from '@/features/widgets/registry'
import { linkItems, permissionItem, queryItems, staticItems, type Ctx } from './commands'
import { GROUPS, type PaletteHost, type PaletteItem } from './types'
import { usePaletteData } from './usePaletteData'

const MAX_ROWS = 50
const MAX_RECENT_ROWS = 5

type Row = { kind: 'header'; group: string } | { kind: 'item'; item: PaletteItem; index: number }

/** Groups in the order they first appear (the best match leads), with fixed positions for the ends. */
const layout = (head: PaletteItem[], ranked: PaletteItem[], tail: PaletteItem[], fixedOrder: boolean): Row[] => {
  const buckets = new Map<string, PaletteItem[]>()
  const add = (i: PaletteItem) => buckets.set(i.group, [...(buckets.get(i.group) ?? []), i])
  head.forEach(add)
  ranked.forEach(add)
  tail.forEach(add)
  const keys = [...buckets.keys()]
  const order = fixedOrder
    ? [...GROUPS].filter((g) => buckets.has(g))
    : [
        ...keys.filter((k) => ['Answer', 'Quick'].includes(k)),
        ...keys.filter((k) => !['Answer', 'Quick', 'Web', 'Your links'].includes(k)),
        ...keys.filter((k) => k === 'Your links'),
        ...keys.filter((k) => k === 'Web'),
      ]
  const rows: Row[] = []
  let index = 0
  for (const g of order) {
    rows.push({ kind: 'header', group: g })
    for (const item of buckets.get(g) ?? []) rows.push({ kind: 'item', item, index: index++ })
  }
  return rows
}

type Props = { host: PaletteHost; onClose: () => void }

/** The palette's content. Mounted only while the palette is open, so nothing here runs when it is closed. */
export function PaletteBody({ host, onClose }: Props) {
  const uid = useId()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [debounced, setDebounced] = useState('')
  const listRef = useRef<HTMLUListElement>(null)

  const data = usePaletteData(true)
  const links = useLinks(true, debounced)
  const catalogue = useWidgetCatalogue()
  const dark = useResolvedAppearance() === 'dark'
  const profileApi = useProfileActions()
  const shortcuts = useWorkspace((s) => s.shortcuts)
  const enabled = useWorkspace((s) => s.enabled)
  const pinned = useWorkspace((s) => s.pinned)
  const focus = useWorkspace((s) => s.focus)
  const screens = useWorkspace((s) => s.screens)
  const screenOrder = useWorkspace((s) => s.screenOrder)
  const activeScreenId = useWorkspace((s) => s.activeScreenId)
  const screenName = useWorkspace((s) => s.screenName)

  // Cheap work (matching what is already in memory) follows every keystroke; the bookmark lookup waits for a pause.
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query), 120)
    return () => window.clearTimeout(t)
  }, [query])

  const ctx = useMemo<Ctx>(
    () => ({
      host,
      state: { shortcuts, enabled, pinned, focus, screens, screenOrder, activeScreenId, screenName },
      catalogue,
      dark,
      profiles: (profileApi.index?.profiles ?? []).map((p) => ({ id: p.id, name: p.name, active: p.id === profileApi.index?.activeId })),
      switchProfile: (id) => void profileApi.switchTo(id),
      bangs: palette.allBangs(data.bangs),
      custom: data.bangs,
      saveBangs: data.saveBangs,
    }),
    // profileApi.switchTo is recreated every render; its inputs are the index and the store, both covered here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      host,
      shortcuts,
      enabled,
      pinned,
      focus,
      screens,
      screenOrder,
      activeScreenId,
      screenName,
      catalogue,
      dark,
      profileApi.index,
      data.bangs,
      data.saveBangs,
    ],
  )

  const pool = useMemo(() => {
    const seen = new Set<string>()
    const fromLinks = [...linkItems(links.top), ...linkItems(links.found)].filter((i) => !seen.has(i.id) && !!seen.add(i.id))
    return [...staticItems(ctx), ...fromLinks]
  }, [ctx, links.top, links.found])

  const rows = useMemo<Row[]>(() => {
    const now = Date.now()
    const q = query.trim()
    const { head, tail } = queryItems(query, ctx)
    const ranked = palette.rank(pool, q, data.recents, now, MAX_ROWS).map((r) => r.item)
    const extras: PaletteItem[] = links.supported && links.missing ? [permissionItem(() => void links.request())] : []
    if (!q) {
      // Nothing typed: what you use most first, then everything by kind.
      const usedIds = new Set(data.recents.filter((r) => palette.frecency(r, now) > 0.5).map((r) => r.id))
      const recent = ranked
        .filter((i) => usedIds.has(i.id))
        .slice(0, MAX_RECENT_ROWS)
        .map((i) => ({ ...i, id: i.id, group: 'Recent' as const }))
      const rest = pool.filter((i) => !recent.some((r) => r.id === i.id))
      return layout([], [...recent, ...rest].slice(0, MAX_ROWS), extras, true)
    }
    const room = Math.max(0, MAX_ROWS - head.length - tail.length - extras.length)
    return layout(head, ranked.slice(0, room), [...extras, ...tail], false)
  }, [query, ctx, pool, data.recents, links])

  const items = useMemo(() => rows.flatMap((r) => (r.kind === 'item' ? [r.item] : [])), [rows])
  const optionId = (i: number) => `${uid}-opt-${i}`

  useEffect(() => setActive(0), [query])
  useEffect(() => {
    document.getElementById(optionId(active))?.scrollIntoView({ block: 'nearest' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, rows])

  const choose = (item: PaletteItem | undefined) => {
    if (!item) return
    if (item.fill !== undefined) {
      setQuery(item.fill)
      return
    }
    if (item.stay) return item.stay()
    if (item.remember) data.record(item.id)
    onClose()
    item.run?.()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const n = items.length
    const fromInput = e.currentTarget === e.target
    const swallow = (fn: () => void) => {
      e.preventDefault()
      fn()
    }
    if (e.key === 'ArrowDown') swallow(() => setActive((i) => (n ? (i + 1) % n : 0)))
    else if (e.key === 'ArrowUp') swallow(() => setActive((i) => (n ? (i - 1 + n) % n : 0)))
    else if (e.key === 'Home' && fromInput) swallow(() => setActive(0))
    else if (e.key === 'End' && fromInput) swallow(() => setActive(Math.max(0, n - 1)))
    else if (e.key === 'Enter') swallow(() => choose(items[active]))
    else if (e.key === 'Tab' && !e.shiftKey && items[active]?.fill !== undefined) swallow(() => choose(items[active]))
  }

  return (
    <div className="flex max-h-[min(34rem,calc(100vh-14vh-2rem))] flex-col" onKeyDown={onKeyDown}>
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={18} className="shrink-0 text-fg-muted" aria-hidden />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          role="combobox"
          aria-expanded="true"
          aria-controls={`${uid}-list`}
          aria-activedescendant={items.length ? optionId(active) : undefined}
          aria-label="Command palette"
          aria-autocomplete="list"
          placeholder="Search actions, shortcuts and widgets, or type a sum, !g, task: ..."
          autoComplete="off"
          spellCheck={false}
          className="h-14 w-full bg-transparent text-md text-fg outline-none placeholder:text-fg-subtle"
        />
        <kbd className="hidden shrink-0 rounded-md px-1.5 text-xs text-fg-subtle shadow-[inset_0_0_0_1px_var(--st-line)] sm:block">Esc</kbd>
      </div>
      <ul ref={listRef} id={`${uid}-list`} role="listbox" aria-label="Results" className="st-scroll min-h-0 flex-1 overflow-y-auto p-1.5">
        {rows.map((row) =>
          row.kind === 'header' ? (
            <li
              key={`h-${row.group}`}
              role="presentation"
              className="px-3 pt-2.5 pb-1 text-xs font-medium tracking-wide text-fg-subtle uppercase"
            >
              {row.group}
            </li>
          ) : (
            <li key={row.item.id} id={optionId(row.index)} role="option" aria-selected={row.index === active}>
              <button
                type="button"
                tabIndex={-1}
                onMouseMove={() => row.index !== active && setActive(row.index)}
                onClick={() => choose(row.item)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-[14px] px-3 py-2 text-left',
                  row.index === active && 'bg-surface-hover',
                )}
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-sunken text-fg-muted">
                  <row.item.icon size={14} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base text-fg">{row.item.title}</span>
                  {row.item.detail && <span className="block truncate text-sm text-fg-subtle">{row.item.detail}</span>}
                </span>
                {row.item.hint && <span className="shrink-0 text-sm text-fg-subtle">{row.item.hint}</span>}
              </button>
            </li>
          ),
        )}
        {items.length === 0 && (
          <li role="presentation" className="px-3 py-6 text-center text-sm text-fg-subtle">
            Nothing matches.
          </li>
        )}
      </ul>
      <p className="sr-only" role="status" aria-live="polite">
        {items.length} results
      </p>
    </div>
  )
}
