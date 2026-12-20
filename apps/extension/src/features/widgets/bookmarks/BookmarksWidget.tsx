import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react'
import {
  ArrowLeft,
  Bookmark,
  BookmarkPlus,
  ChevronRight,
  Clock,
  Folder,
  FolderPlus,
  LayoutGrid,
  Shapes,
  List as ListIcon,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  bookmarkLayout,
  GROUP_NAMES,
  groupBookmarks,
  OTHER_GROUP,
  pathTo,
  searchBookmarks,
  type BookmarkItem,
  type BookmarkLayout,
} from '@stilltab/core'
import { Button, cn, IconButton } from '@stilltab/ui'
import { isDemo } from '@/shared/platform/asset'
import { editBookmarks } from '@/shared/platform/browserLinks'
import { Menu, TaskDialog, type MenuItem, type MenuState, type Task } from './Actions'
import { DRAG, Groups, RowList, rowKeys, Tiles, type Row, type RowActions } from './Rows'
import { useBookmarkPrefs, useBookmarkTree, useFavourites, useGroupChoices, type View } from './useBookmarks'

const RECENT = 40

/** The layout follows the space the widget is given, in a dock panel or at any size on the page. */
function useLayout() {
  const [layout, setLayout] = useState<BookmarkLayout>('list')
  const [favouriteRows, setFavouriteRows] = useState(2)
  const observer = useRef<ResizeObserver | null>(null)
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect()
    if (!el) return
    observer.current = new ResizeObserver(() =>
      requestAnimationFrame(() => {
        setLayout(bookmarkLayout(el.clientWidth, el.clientHeight))
        // Favourites give way to the list in a short widget: none, then one row, then two.
        setFavouriteRows(el.clientHeight < 230 ? 0 : el.clientHeight < 340 ? 1 : 2)
      }),
    )
    observer.current.observe(el)
  }, [])
  return { layout, favouriteRows, ref }
}

/** Your browser's bookmarks: search, favourites, folders. Read and changed in place, never sent anywhere. */
export function BookmarksWidget() {
  const { supported, granted, index, request } = useBookmarkTree()
  const [declined, setDeclined] = useState(false)

  if (!supported) {
    return (
      <p className="px-1 py-3 text-base text-fg-muted">
        Bookmarks are read from your browser, so they only appear in the Stilltab extension, not on this page.
      </p>
    )
  }
  if (granted === false) {
    return (
      <div className="grid gap-3 rounded-field bg-surface-sunken p-3">
        <p className="flex items-start gap-2 text-sm text-fg-muted">
          <ShieldCheck size={16} aria-hidden className="mt-0.5 shrink-0 text-fg-subtle" />
          <span>
            Chrome will ask to read and change your bookmarks. Stilltab reads them while this widget is open, changes them only when you do,
            and never sends them anywhere.
          </span>
        </p>
        {declined && (
          <p role="status" className="text-sm text-fg">
            Permission wasn’t granted, so no bookmarks are shown. You can try again whenever you like.
          </p>
        )}
        <div>
          <Button variant="primary" size="sm" icon={<Bookmark size={14} />} onClick={async () => setDeclined(!(await request()))}>
            {declined ? 'Try again' : 'Show my bookmarks'}
          </Button>
        </div>
      </div>
    )
  }
  return index ? <Explorer index={index} /> : <div className="h-40" aria-busy="true" />
}

function Explorer({ index }: { index: NonNullable<ReturnType<typeof useBookmarkTree>['index']> }) {
  const { layout, favouriteRows, ref } = useLayout()
  const { view, setView, colors, setColor, icons, setIcons } = useBookmarkPrefs()
  const { favourites, toggle, replace } = useFavourites()
  const { chosen, choose } = useGroupChoices()
  const [query, setQuery] = useState('')
  const [menu, setMenu] = useState<MenuState | null>(null)
  const [task, setTask] = useState<Task | null>(null)
  const [status, setStatus] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const searching = !!query.trim()

  useEffect(() => {
    if (!status) return
    const t = window.setTimeout(() => setStatus(''), 2500)
    return () => window.clearTimeout(t)
  }, [status])

  // A remembered folder may since have been deleted: fall back to the top.
  const folder = view.kind === 'folder' && view.id ? index.byId.get(view.id) : undefined
  const path = useMemo(() => pathTo(index, folder?.id), [index, folder?.id])
  const recent = useMemo(() => [...index.links].sort((a, b) => b.added - a.added).slice(0, RECENT), [index])
  const starred = useMemo(() => {
    const byUrl = new Map(index.links.map((l) => [l.url!, l]))
    return favourites.flatMap((u) => byUrl.get(u) ?? [])
  }, [index, favourites])
  const where = useCallback((item: BookmarkItem) => pathTo(index, item.parentId).at(-1)?.title, [index])

  const rows: Row[] = useMemo(() => {
    if (searching)
      return searchBookmarks(index, query).map((h) => ({
        item: h.item,
        titleRanges: h.titleRanges,
        hostRanges: h.hostRanges,
        sub: h.path || undefined,
      }))
    const items = view.kind === 'folder' ? (folder ? folder.childIds : index.rootIds).map((id) => index.byId.get(id)!) : recent
    // Folders first, each group in the browser's own order.
    const ordered = view.kind === 'folder' ? [...items.filter((i) => !i.url), ...items.filter((i) => i.url)] : items
    return ordered.map((item) => ({
      item,
      sub:
        view.kind === 'folder' || !item.url
          ? undefined
          : [where(item), new URL(item.url).hostname.replace(/^www\./, '')].filter(Boolean).join(' · '),
    }))
  }, [index, query, searching, view.kind, recent, folder, where])

  const groups = useMemo(() => groupBookmarks(index.links, chosen), [index, chosen])
  // A remembered group may since have emptied: show them all.
  const only = view.kind === 'groups' ? groups.find((g) => g.name === view.name)?.name : undefined
  const showGroup = (name?: string) => (setQuery(''), setView({ kind: 'groups', name }))

  const openFolder = (id?: string) => {
    setQuery('')
    setView({ kind: 'folder', id })
  }

  const move = (id: string, parentId: string, at?: number) =>
    void editBookmarks()
      ?.move(id, { parentId, ...(at === undefined ? {} : { index: at }) })
      .catch(() => setStatus('That cannot be moved there.'))

  const menuFor = (item: BookmarkItem, x: number, y: number) => {
    // Chrome's own top folders cannot change, and neither can the demo's samples.
    const fixed = !item.parentId || isDemo
    const items: MenuItem[] = item.url
      ? [
          { label: 'Open', run: () => window.location.assign(item.url!) },
          { label: 'Open in new tab', run: () => void window.open(item.url, '_blank', 'noopener') },
          { label: favourites.includes(item.url) ? 'Remove from favourites' : 'Add to favourites', run: () => toggle(item.url!) },
          {
            label: 'Change group…',
            run: () =>
              setTask({
                kind: 'group',
                item,
                current: chosen[item.url!] ?? '',
                names: [...new Set([...GROUP_NAMES, ...Object.values(chosen), OTHER_GROUP])],
              }),
          },
          {
            label: 'Copy address',
            run: () =>
              void navigator.clipboard.writeText(item.url!).then(
                () => setStatus('Address copied'),
                () => setStatus('Could not copy'),
              ),
          },
        ]
      : [{ label: 'Open folder', run: () => openFolder(item.id) }]
    if (item.url && (searching || view.kind !== 'folder')) items.push({ label: 'Show in folder', run: () => openFolder(item.parentId) })
    if (!fixed)
      items.push(
        { label: item.url ? 'Edit…' : 'Rename…', run: () => setTask({ kind: 'edit', item }) },
        { label: 'Move to…', run: () => setTask({ kind: 'move', item }) },
        { label: 'Delete…', danger: true, run: () => setTask({ kind: 'delete', item }) },
      )
    setMenu({
      x,
      y,
      items,
      title: item.title,
      colors: item.url ? undefined : { value: colors[item.id], pick: (c) => setColor(item.id, c) },
    })
  }

  const inFolder = !searching && view.kind === 'folder'
  const actions: RowActions = {
    openFolder,
    menu: menuFor,
    drop:
      inFolder && !isDemo
        ? (dragged, onto) => {
            if (!onto.url) move(dragged, onto.id)
            else if (folder) move(dragged, folder.id, folder.childIds.indexOf(onto.id))
          }
        : undefined,
  }

  /** Lets a row be dragged onto a folder shown outside the list (sidebar, breadcrumbs). */
  const target = (id: string) => ({
    onDragOver: (e: DragEvent) => e.dataTransfer.types.includes(DRAG) && e.preventDefault(),
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      const dragged = e.dataTransfer.getData(DRAG)
      if (dragged && dragged !== id) move(dragged, id)
    },
  })

  const expanded = layout === 'twoPane'
  const addTo = folder?.id ?? index.rootIds[0]
  const favouritesRow = !searching && view.kind === 'recent' && starred.length > 0 && favouriteRows > 0 && (
    <Tiles items={starred} label="Favourites" maxRows={expanded ? 1 : favouriteRows} actions={actions} />
  )

  const searchBox = (
    <div className="relative flex shrink-0 items-center">
      <Search size={14} aria-hidden className="pointer-events-none absolute left-2.5 text-fg-subtle" />
      <input
        ref={search}
        type="text"
        role="searchbox"
        aria-label="Search bookmarks"
        placeholder="Search bookmarks"
        value={query}
        data-no-swipe
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && query) {
            e.stopPropagation() // closing the panel is for the next press
            setQuery('')
          } else if (e.key === 'Enter' && rows[0]) {
            const top = rows[0].item
            if (top.url) window.location.assign(top.url)
            else openFolder(top.id)
          }
        }}
        className="h-8 w-full rounded-field border border-line bg-surface-sunken pr-7 pl-8 text-sm text-fg outline-none placeholder:text-fg-subtle focus-visible:border-accent focus-visible:outline-none"
      />
      {query && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => (setQuery(''), search.current?.focus())}
          className="absolute right-1.5 grid size-5 place-items-center rounded text-fg-muted hover:text-fg"
        >
          <X size={13} aria-hidden />
        </button>
      )}
    </div>
  )

  const add = !isDemo && (
    <div className="flex shrink-0 items-center">
      <IconButton size="sm" label="Add bookmark" onClick={() => setTask({ kind: 'add', parentId: addTo })}>
        <BookmarkPlus size={15} />
      </IconButton>
      <IconButton size="sm" label="New folder" onClick={() => setTask({ kind: 'folder', parentId: addTo })}>
        <FolderPlus size={15} />
      </IconButton>
    </div>
  )

  const crumbs = inFolder && (
    <nav aria-label="Folder path" className="flex min-w-0 flex-1 items-center gap-0.5">
      {path.length > 0 && (
        <IconButton size="sm" label="Back" onClick={() => openFolder(folder?.parentId)}>
          <ArrowLeft size={14} />
        </IconButton>
      )}
      <ol className="flex min-w-0 items-center text-sm text-fg-muted">
        {[undefined, ...path].map((p, i, all) => {
          const current = i === all.length - 1
          // Deep folders keep the top, the parent and where you are.
          if (all.length > 3 && i > 0 && i < all.length - 2)
            return i === 1 ? (
              <li key="more" aria-hidden className="flex items-center">
                <ChevronRight size={12} className="text-fg-subtle" />…
              </li>
            ) : null
          return (
            <li key={p?.id ?? 'top'} className={cn('flex items-center', i > 0 && 'min-w-0')}>
              {i > 0 && <ChevronRight size={12} aria-hidden className="shrink-0 text-fg-subtle" />}
              <button
                type="button"
                title={p?.title ?? 'All folders'}
                aria-current={current ? 'page' : undefined}
                onClick={() => openFolder(p?.id)}
                {...(p ? target(p.id) : {})}
                className={cn(
                  'min-w-0 truncate rounded px-1 hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-accent',
                  current && 'font-semibold text-fg',
                )}
              >
                {p?.title ?? 'Folders'}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )

  const listLabel = searching ? 'Matching bookmarks' : view.kind === 'folder' ? 'Folder contents' : 'Recent bookmarks'
  const empty = searching
    ? `No bookmarks match “${query.trim()}”.`
    : view.kind === 'folder'
      ? 'This folder is empty.'
      : 'No bookmarks yet. Add one here, or bookmark a page in Chrome.'
  const chip = (name: string | undefined, label: string) => (
    <button
      key={label}
      type="button"
      aria-pressed={only === name}
      onClick={() => showGroup(name)}
      className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium text-fg-muted hover:text-fg aria-pressed:bg-surface-hover aria-pressed:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      {label}
    </button>
  )
  const chips = !searching && (icons || view.kind === 'groups') && groups.length > 0 && (
    <div role="group" aria-label="Group filter" className="flex shrink-0 gap-0.5 overflow-x-auto [scrollbar-width:none]">
      {chip(undefined, 'All')}
      {groups.map((g) => chip(g.name, g.name))}
    </div>
  )

  const list =
    !searching && view.kind === 'groups' && groups.length ? (
      <Groups groups={groups} only={only} show={showGroup} actions={actions} />
    ) : rows.length ? (
      <RowList key={`${listLabel}${folder?.id}${query}`} rows={rows} label={listLabel} colors={colors} actions={actions} />
    ) : (
      <p role="status" className="grid flex-1 place-content-center px-3 py-4 text-center text-sm text-fg-muted">
        {empty}
      </p>
    )

  const tab = (v: View, label: string) => (
    <button
      type="button"
      aria-pressed={view.kind === v.kind}
      onClick={() => setView(v)}
      className="rounded-md px-2 py-1 text-xs font-medium text-fg-muted hover:text-fg aria-pressed:bg-surface-hover aria-pressed:text-fg focus-visible:outline-2 focus-visible:outline-accent"
    >
      {label}
    </button>
  )

  let body: ReactNode
  if (icons && !searching) {
    // Chosen by the toggle, so it looks the same at every size: favourites, then each group, all as icons.
    const sections = [
      ...(starred.length && !only ? [{ name: 'Favourites', links: starred }] : []),
      ...groups.filter((g) => !only || g.name === only),
    ]
    body = (
      <>
        {chips}
        <div className="st-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {sections.map(({ name, links }) => (
            <section key={name} className="pb-2 [contain-intrinsic-size:auto_6rem] [content-visibility:auto]">
              <h3 className="truncate border-b border-line px-1 pb-1 text-2xs font-semibold tracking-wider text-fg-subtle uppercase">
                {name}
              </h3>
              <div className="pt-1.5">
                <Tiles items={links} label={name} actions={actions} />
              </div>
            </section>
          ))}
          {!sections.length && (
            <p role="status" className="py-3 text-center text-sm text-fg-muted">
              {empty}
            </p>
          )}
        </div>
      </>
    )
  } else if (expanded) {
    const side = (key: string, icon: ReactNode, label: string, on: boolean, go: () => void, count: number, depth = 0, drop?: string) => (
      <li key={key}>
        <button
          type="button"
          aria-current={on ? 'page' : undefined}
          onClick={() => (setQuery(''), go())}
          {...(drop ? target(drop) : {})}
          style={{ paddingLeft: 8 + Math.min(depth, 3) * 12 }}
          className="flex h-8 w-full items-center gap-2 rounded-field pr-2 text-left text-sm text-fg-muted hover:bg-surface-hover hover:text-fg aria-[current=page]:bg-surface-hover aria-[current=page]:font-medium aria-[current=page]:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
        >
          {icon}
          <span className="min-w-0 flex-1 truncate" title={label}>
            {label}
          </span>
          <span className="text-2xs text-fg-subtle tabular-nums">{count}</span>
        </button>
      </li>
    )
    // Top folders and their children are always listed; deeper ones open along the way to where you are.
    const open = new Set([...index.rootIds, ...path.map((p) => p.id)])
    const branch = (ids: string[], depth: number): ReactNode[] =>
      ids.flatMap((id) => {
        const f = index.byId.get(id)!
        if (f.url) return []
        const icon = (
          <Folder
            size={14}
            aria-hidden
            className="shrink-0"
            style={colors[id] ? { color: colors[id], fill: colors[id], fillOpacity: 0.28 } : undefined}
          />
        )
        const li = side(id, icon, f.title, inFolder && folder?.id === id, () => openFolder(id), f.count, depth, id)
        return open.has(id) ? [li, ...branch(f.childIds, depth + 1)] : [li]
      })
    body = (
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(9rem,32%)_minmax(0,1fr)] gap-3">
        <nav aria-label="Bookmark folders" className="st-scroll min-h-0 overflow-y-auto border-r border-line pr-2">
          <ul>
            {side(
              'groups',
              <Shapes size={14} aria-hidden />,
              'Groups',
              !searching && view.kind === 'groups',
              () => setView({ kind: 'groups' }),
              index.links.length,
            )}
            {side(
              'recent',
              <Clock size={14} aria-hidden />,
              'Recent',
              !searching && view.kind === 'recent',
              () => setView({ kind: 'recent' }),
              recent.length,
            )}
          </ul>
          <ul className="mt-2 border-t border-line pt-2">{branch(index.rootIds, 0)}</ul>
        </nav>
        <div className="flex min-h-0 min-w-0 flex-col gap-1.5">
          {favouritesRow}
          <div className="flex min-h-7 shrink-0 items-center justify-between gap-2">
            {crumbs || (
              <p className="truncate px-1 text-sm font-semibold text-fg">
                {searching ? `${rows.length} found` : view.kind === 'groups' ? 'Groups' : 'Recent'}
              </p>
            )}
            {add}
          </div>
          {chips}
          {list}
        </div>
      </div>
    )
  } else {
    body = (
      <>
        {favouritesRow}
        {!searching && (
          <div className="flex shrink-0 items-center justify-between gap-1">
            <div role="group" aria-label="View" className="flex gap-0.5">
              {tab({ kind: 'groups' }, 'Groups')}
              {tab({ kind: 'recent' }, 'Recent')}
              {tab({ kind: 'folder' }, 'Folders')}
            </div>
            {add}
          </div>
        )}
        {inFolder && path.length > 0 && <div className="flex shrink-0">{crumbs}</div>}
        {chips}
        {list}
      </>
    )
  }

  return (
    <div
      ref={ref}
      data-layout={layout}
      data-no-swipe
      className="relative flex h-[min(26rem,60vh)] min-h-0 flex-col gap-2 [[data-widget]_&]:h-full"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' && e.altKey && folder) {
          e.preventDefault()
          openFolder(folder.parentId)
        } else rowKeys(e, search.current)
      }}
    >
      <div className="flex shrink-0 items-center gap-1">
        <div className="min-w-0 flex-1">{searchBox}</div>
        <IconButton size="sm" label={icons ? 'Show as list' : 'Show as icons'} onClick={() => setIcons(!icons)}>
          {icons ? <ListIcon size={15} /> : <LayoutGrid size={15} />}
        </IconButton>
      </div>
      {body}
      <p
        role="status"
        aria-live="polite"
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-1 mx-auto w-max max-w-full rounded-full bg-surface-strong px-3 py-1 text-xs text-fg shadow-soft',
          !status && 'sr-only',
        )}
      >
        {status}
      </p>
      {menu && <Menu menu={menu} onClose={() => setMenu(null)} />}
      <TaskDialog task={task} index={index} onClose={() => setTask(null)} onUrlChange={replace} onGroup={choose} />
    </div>
  )
}
