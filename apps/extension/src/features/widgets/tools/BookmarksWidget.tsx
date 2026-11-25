import { useState } from 'react'
import { Bookmark, ShieldCheck } from 'lucide-react'
import { Button, inputClass } from '@stilltab/ui'
import { useLinks } from '@/shared/quicklinks/useLinks'

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** Search and open your browser bookmarks. Read on demand from Chrome, never stored or sent anywhere. */
export function BookmarksWidget() {
  const [query, setQuery] = useState('')
  const { supported, grants, found, request } = useLinks(true, query)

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
        <div>
          <Button variant="primary" size="sm" icon={<Bookmark size={14} />} onClick={() => void request()}>
            Show my bookmarks
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <input
        aria-label="Search bookmarks"
        className={inputClass}
        placeholder="Search bookmarks"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {found.length === 0 ? (
        <p className="px-1 py-3 text-sm text-fg-subtle">{query.trim() ? 'No bookmarks match.' : 'No bookmarks yet.'}</p>
      ) : (
        <ul className="st-scroll grid max-h-72 overflow-y-auto">
          {found.map((l) => (
            <li key={l.url}>
              <a
                href={l.url}
                className="block rounded-field px-2 py-2 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="block truncate text-base text-fg">{l.title}</span>
                <span className="block truncate text-xs text-fg-subtle">{host(l.url)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
