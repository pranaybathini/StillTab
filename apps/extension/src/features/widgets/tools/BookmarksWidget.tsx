import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowLeft, Bookmark, Folder, ShieldCheck } from 'lucide-react'
import { Button, inputClass } from '@stilltab/ui'
import { TabFavicon } from '@/features/widgets/stash/TabFavicon'
import { bookmarkFolder, onBookmarksChanged, type Entry } from '@/shared/platform/browserLinks'
import { useLinks } from '@/shared/quicklinks/useLinks'

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

const rowClass =
  'flex items-center gap-3 rounded-field px-2 py-2 hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent'

/** Search and open your browser bookmarks. Read on demand from Chrome, never stored or sent anywhere. */
export function BookmarksWidget() {
  const [query, setQuery] = useState('')
  const [declined, setDeclined] = useState(false)
  const { supported, grants, found, request } = useLinks(true, query)
  const [view, setView] = useState<'recent' | 'folders'>('recent')
  const [path, setPath] = useState<{ id?: string; title: string }[]>([]) // folders opened so far; empty = top level
  const [entries, setEntries] = useState<Entry[]>([])
  const [folderRevision, setFolderRevision] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)

  const browsing = view === 'folders' && !query.trim()
  const here = path[path.length - 1]?.id
  useEffect(() => {
    if (!browsing || !grants.bookmarks) return
    return onBookmarksChanged(() => setFolderRevision((revision) => revision + 1))
  }, [browsing, grants.bookmarks])
  useEffect(() => {
    if (!browsing || !grants.bookmarks) return
    let stale = false
    void bookmarkFolder(here).then((r) => !stale && setEntries(r))
    return () => {
      stale = true
    }
  }, [browsing, grants.bookmarks, here, folderRevision])

  if (!supported) {
    return (
      <p className="px-1 py-3 text-base text-fg-muted">
        Bookmarks are read from your browser, so they only appear in the Stilltab extension, not on this page.
      </p>
    )
  }

  if (!grants.bookmarks) {
    return (
      <div className="grid gap-3 rounded-field bg-surface-sunken p-3">
        <p className="flex items-start gap-2 text-sm text-fg-muted">
          <ShieldCheck size={16} aria-hidden className="mt-0.5 shrink-0 text-fg-subtle" />
          <span>
            Chrome will ask to read your bookmarks. They are read only while this widget is open, and never stored or sent anywhere.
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

  const rows = () => Array.from(list.current?.querySelectorAll<HTMLElement>('[data-row]') ?? [])

  /** Up and down move through the results from anywhere in the widget; going up from the first row returns to the search box. */
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const all = rows()
    const at = all.indexOf(document.activeElement as HTMLElement)
    const next = e.key === 'ArrowDown' ? at + 1 : at - 1
    e.preventDefault()
    if (next < 0) input.current?.focus()
    else all[Math.min(next, all.length - 1)]?.focus()
  }

  const clear = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape' && query) {
      e.stopPropagation() // closing the panel is for the next press
      setQuery('')
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2" onKeyDown={onKeyDown}>
      <input
        ref={input}
        type="search"
        aria-label="Search bookmarks"
        className={inputClass}
        placeholder="Search bookmarks"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={clear}
      />
      {!query.trim() && (
        <div className="flex items-center gap-1" role="group" aria-label="View">
          {(['recent', 'folders'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => {
                setView(v)
                setPath([])
              }}
              className="rounded-field px-2.5 py-1 text-sm text-fg-muted hover:bg-surface-hover aria-pressed:bg-surface-sunken aria-pressed:text-fg focus-visible:outline-2 focus-visible:outline-accent"
            >
              {v === 'recent' ? 'Recent' : 'Folders'}
            </button>
          ))}
        </div>
      )}
      {browsing && path.length > 0 && (
        <button
          type="button"
          onClick={() => setPath(path.slice(0, -1))}
          className="flex items-center gap-2 rounded-field px-2 py-1.5 text-sm text-fg-muted hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-accent"
        >
          <ArrowLeft size={14} aria-hidden />
          <span className="truncate">{path.map((p) => p.title).join(' / ')}</span>
          <span className="sr-only">Back</span>
        </button>
      )}
      {browsing ? (
        entries.length === 0 ? (
          <p className="px-1 py-3 text-sm text-fg-muted" role="status">
            This folder is empty.
          </p>
        ) : (
          <ul ref={list} className="st-scroll grid max-h-72 overflow-y-auto" aria-label="Folder contents">
            {entries.map((e) => (
              <li key={e.kind === 'folder' ? `f${e.id}` : e.url}>
                {e.kind === 'folder' ? (
                  <button
                    type="button"
                    data-row
                    onClick={() => setPath([...path, { id: e.id, title: e.title }])}
                    className={`${rowClass} w-full text-left`}
                  >
                    <Folder size={18} aria-hidden className="shrink-0 text-fg-muted" />
                    <span className="min-w-0 flex-1 truncate text-base text-fg">{e.title}</span>
                  </button>
                ) : (
                  <a href={e.url} data-row className={rowClass}>
                    <TabFavicon url={e.url} size={18} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base text-fg">{e.title}</span>
                      <span className="block truncate text-xs text-fg-muted">{host(e.url)}</span>
                    </span>
                  </a>
                )}
              </li>
            ))}
          </ul>
        )
      ) : found.length === 0 ? (
        <p className="px-1 py-3 text-sm text-fg-muted" role="status">
          {query.trim() ? `No bookmarks match “${query.trim()}”.` : 'No bookmarks yet. Bookmark a page in Chrome and it shows up here.'}
        </p>
      ) : (
        <ul
          ref={list}
          className="st-scroll grid max-h-72 overflow-y-auto"
          aria-label={query.trim() ? 'Matching bookmarks' : 'Recent bookmarks'}
        >
          {found.map((l) => (
            <li key={l.url}>
              <a href={l.url} data-row className={rowClass}>
                <TabFavicon url={l.url} size={18} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base text-fg">{l.title}</span>
                  <span className="block truncate text-xs text-fg-muted">{l.folder ? `${l.folder} · ${host(l.url)}` : host(l.url)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
