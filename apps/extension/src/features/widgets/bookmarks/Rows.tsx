import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent, type MouseEvent } from 'react'
import { ChevronRight, Folder, MoreHorizontal } from 'lucide-react'
import { hostName, type BookmarkGroup, type BookmarkItem, type Ranges } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { TabFavicon } from '@/features/widgets/stash/TabFavicon'

export const ROW = 44
/** Rows drawn beyond the visible area, so arrow keys and fast scrolling never reach a gap. */
const OVERSCAN = 8

export type Row = { item: BookmarkItem; sub?: string; titleRanges?: Ranges; hostRanges?: Ranges }

export type RowActions = {
  openFolder: (id: string) => void
  menu: (item: BookmarkItem, x: number, y: number) => void
  /** Present in a folder, where dropping reorders or files something away. */
  drop?: (dragged: string, onto: BookmarkItem) => void
}

export const DRAG = 'application/x-stilltab-bookmark'

export function Highlight({ text, ranges }: { text: string; ranges?: Ranges }) {
  if (!ranges?.length) return text
  const out = []
  let at = 0
  for (const [from, to] of [...ranges].sort((a, b) => a[0] - b[0])) {
    if (to <= at) continue
    out.push(text.slice(at, Math.max(at, from)))
    out.push(
      <mark key={from} className="rounded-[2px] bg-transparent font-semibold text-accent">
        {text.slice(Math.max(at, from), to)}
      </mark>,
    )
    at = to
  }
  out.push(text.slice(at))
  return out
}

const openMenu = (e: MouseEvent, item: BookmarkItem, menu: RowActions['menu']) => {
  e.preventDefault()
  e.stopPropagation()
  // From the keyboard there is no pointer position: open beside the row.
  const r = e.currentTarget.getBoundingClientRect()
  menu(item, e.clientX || r.right - 24, e.clientY || r.bottom - 8)
}

function BookmarkRow({ row, color, actions }: { row: Row; color?: string; actions: RowActions }) {
  const { item } = row
  const [over, setOver] = useState(false)
  const main =
    'flex min-w-0 flex-1 items-center gap-2.5 self-stretch rounded-field pl-2 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent'
  const sub = row.sub ?? (item.url ? hostName(item.url) : undefined)
  const body = (
    <>
      <span className={cn('grid size-6 shrink-0 place-items-center', item.url && 'rounded-md bg-plate')}>
        {item.url ? (
          <TabFavicon url={item.url} size={16} onPlate />
        ) : (
          <Folder size={17} aria-hidden style={color ? { color, fill: color, fillOpacity: 0.28 } : undefined} className="text-fg-muted" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm leading-5 font-medium text-fg">
          <Highlight text={item.title} ranges={row.titleRanges} />
        </span>
        {sub && (
          <span className="block truncate text-xs leading-4 text-fg-subtle">
            {row.hostRanges?.length && item.url ? <Highlight text={hostName(item.url)} ranges={row.hostRanges} /> : sub}
          </span>
        )}
      </span>
    </>
  )
  const drag = {
    draggable: !!item.parentId,
    onDragStart: (e: DragEvent) => {
      e.stopPropagation()
      e.dataTransfer.setData(DRAG, item.id)
    },
    onDragOver: (e: DragEvent) => {
      if (!actions.drop || !e.dataTransfer.types.includes(DRAG)) return
      e.preventDefault()
      setOver(true)
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      setOver(false)
      const id = e.dataTransfer.getData(DRAG)
      if (id && id !== item.id) actions.drop?.(id, item)
    },
  }
  return (
    <li
      {...drag}
      onContextMenu={(e) => openMenu(e, item, actions.menu)}
      style={{ height: ROW }}
      className={cn(
        'group/row flex items-center rounded-field hover:bg-surface-hover focus-within:bg-surface-hover',
        over && 'ring-1 ring-accent ring-inset',
      )}
    >
      {item.url ? (
        <a href={item.url} data-row title={`${item.title}\n${item.url}`} className={main} draggable={false}>
          {body}
        </a>
      ) : (
        <button type="button" data-row title={item.title} className={main} onClick={() => actions.openFolder(item.id)}>
          {body}
          <span className="shrink-0 text-xs text-fg-subtle tabular-nums" aria-label={`${item.count} bookmarks`}>
            {item.count}
          </span>
          <ChevronRight size={14} aria-hidden className="shrink-0 text-fg-subtle" />
        </button>
      )}
      <button
        type="button"
        aria-label={`Actions for ${item.title}`}
        aria-haspopup="menu"
        onClick={(e) => openMenu(e, item, actions.menu)}
        className="mr-1 grid size-7 shrink-0 place-items-center rounded-md text-fg-muted opacity-0 group-hover/row:opacity-100 hover:bg-surface-hover hover:text-fg focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-accent [@media(hover:none)]:opacity-100"
      >
        <MoreHorizontal size={15} aria-hidden />
      </button>
    </li>
  )
}

/** A windowed list: rows have one height, so only those in view are drawn however many there are. */
export function RowList({
  rows,
  label,
  colors,
  actions,
}: {
  rows: Row[]
  label: string
  colors: Record<string, string>
  actions: RowActions
}) {
  const box = useRef<HTMLDivElement>(null)
  const [view, setView] = useState({ top: 0, height: 600 })
  const measure = () => box.current && setView({ top: box.current.scrollTop, height: box.current.clientHeight })
  useEffect(() => {
    if (!box.current) return
    const ro = new ResizeObserver(() => requestAnimationFrame(measure))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  const first = Math.max(0, Math.floor(view.top / ROW) - OVERSCAN)
  const last = Math.min(rows.length, Math.ceil((view.top + view.height) / ROW) + OVERSCAN)
  return (
    <div ref={box} onScroll={measure} className="st-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div style={{ height: rows.length * ROW }}>
        <ul aria-label={label} style={{ transform: `translateY(${first * ROW}px)` }}>
          {rows.slice(first, last).map((row) => (
            <BookmarkRow key={row.item.id} row={row} color={colors[row.item.id]} actions={actions} />
          ))}
        </ul>
      </div>
    </div>
  )
}

/** Links shown per group while all groups are on screen. */
const PER_GROUP = 6

/** Bookmarks under their group names, in as many columns as fit. */
export function Groups({
  groups,
  only,
  show,
  actions,
}: {
  groups: BookmarkGroup[]
  /** One group picked by its chip: shown alone, in full. */
  only?: string
  show: (name: string) => void
  actions: RowActions
}) {
  const shown = groups.filter((g) => !only || g.name === only)
  const limit = only ? Infinity : PER_GROUP
  return (
    <div className="st-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <ul aria-label="Groups" className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] items-start gap-x-3 gap-y-3">
        {shown.map(({ name, links }) => (
          <li key={name} className="min-w-0 [contain-intrinsic-size:auto_10rem] [content-visibility:auto]">
            <h3 className="truncate border-b border-line px-1 pb-1 text-2xs font-semibold tracking-wider text-fg-subtle uppercase">
              {name}
            </h3>
            <ul aria-label={name} className="pt-1">
              {links.slice(0, limit).map((item) => (
                <li
                  key={item.id}
                  onContextMenu={(e) => openMenu(e, item, actions.menu)}
                  className="group/row flex h-8 items-center rounded-field hover:bg-surface-hover focus-within:bg-surface-hover"
                >
                  <a
                    href={item.url}
                    data-row
                    title={`${item.title}\n${item.url}`}
                    className="flex min-w-0 flex-1 items-center gap-2 self-stretch rounded-field pl-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                  >
                    <span className="grid size-5 shrink-0 place-items-center rounded-md bg-plate">
                      <TabFavicon url={item.url!} size={14} onPlate />
                    </span>
                    <span className="truncate text-sm text-fg">{item.title}</span>
                  </a>
                  <button
                    type="button"
                    aria-label={`Actions for ${item.title}`}
                    aria-haspopup="menu"
                    onClick={(e) => openMenu(e, item, actions.menu)}
                    className="hidden size-6 shrink-0 place-items-center rounded-md text-fg-muted group-focus-within/row:grid group-hover/row:grid hover:text-fg focus-visible:outline-2 focus-visible:outline-accent [@media(hover:none)]:grid"
                  >
                    <MoreHorizontal size={14} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            {links.length > limit && (
              <button
                type="button"
                data-row
                onClick={() => show(name)}
                className="rounded px-1 text-xs text-fg-subtle hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
              >
                {links.length - limit} more
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Favourites as icons: the quickest way in. */
export function Tiles({ items, label, maxRows, actions }: { items: BookmarkItem[]; label: string; maxRows?: number; actions: RowActions }) {
  return (
    <ul
      aria-label={label}
      className={cn(
        'grid shrink-0 grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-x-1 gap-y-1.5',
        maxRows ? 'overflow-hidden' : null,
      )}
      style={maxRows ? { maxHeight: maxRows * 66 - 6 } : undefined}
    >
      {items.map((item) => (
        <li key={item.id} onContextMenu={(e) => openMenu(e, item, actions.menu)}>
          <a
            href={item.url}
            data-row
            title={`${item.title}\n${item.url}`}
            className="h-[3.75rem] grid content-start justify-items-center gap-1 rounded-field pt-1 hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
          >
            <span className="grid size-9 place-items-center rounded-[11px] bg-plate shadow-soft">
              <TabFavicon url={item.url!} size={18} onPlate />
            </span>
            <span className="w-full truncate px-0.5 text-center text-2xs text-fg-muted">{item.title}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

/** Up and down move between rows from anywhere in the widget; up from the first returns to search. */
export const rowKeys = (e: KeyboardEvent<HTMLElement>, search: HTMLElement | null) => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
  const all = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[data-row]'))
  const at = all.indexOf(document.activeElement as HTMLElement)
  e.preventDefault()
  const next = e.key === 'ArrowDown' ? at + 1 : at - 1
  if (next < 0) search?.focus()
  else all[Math.min(next, all.length - 1)]?.focus()
}
