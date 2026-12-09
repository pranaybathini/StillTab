import { useMemo, useState } from 'react'
import { Bookmark, ChevronDown } from 'lucide-react'
import { hostOf, palette } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { Link } from '@/shared/platform/browserLinks'
import { useLinks } from './useLinks'

type Props = { onPick: (link: Link) => void }

/**
 * "Choose from your sites" for the add-shortcut form: top sites and bookmarks, with their own permission prompt.
 * Hidden where the browser has no such API (the plain web build). The permission is asked only when this is opened.
 */
export function QuickLinksPicker({ onPick }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const links = useLinks(open, query)

  const shown = useMemo(() => {
    const seen = new Set<string>()
    const all = [...links.top, ...links.found].filter((l) => !seen.has(l.url) && !!seen.add(l.url))
    const items = all.map((l) => ({ id: l.url, title: l.title, keywords: l.url, link: l }))
    return palette.rank(items, query, [], 0, 8).map((r) => r.item.link)
  }, [links.top, links.found, query])

  if (!links.supported) return null
  return (
    <div className="grid gap-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 self-start rounded-field text-sm text-fg-muted transition-colors hover:text-fg"
      >
        <Bookmark size={14} aria-hidden /> Choose from your bookmarks and top sites
        <ChevronDown size={14} aria-hidden className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open &&
        (links.missing ? (
          <div className="grid gap-2 rounded-field bg-surface-sunken p-3 text-sm text-fg-muted">
            <p>
              Chrome will ask to read your bookmarks and most visited sites. They are read only when you open this list, and never stored or
              sent anywhere.
            </p>
            <button
              type="button"
              onClick={() => void links.request()}
              className="self-start rounded-field bg-accent px-3 py-1.5 text-accent-fg"
            >
              Allow
            </button>
          </div>
        ) : (
          <div className="grid gap-1.5">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter your sites"
              aria-label="Filter your sites"
              className="h-9 rounded-field bg-surface-sunken px-3 text-sm text-fg outline-none placeholder:text-fg-subtle"
            />
            <ul className="grid max-h-44 gap-0.5 overflow-y-auto">
              {shown.map((l) => (
                <li key={l.url}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(l)
                      setOpen(false)
                    }}
                    className="flex w-full items-baseline gap-2 rounded-field px-2 py-1.5 text-left hover:bg-surface-hover"
                  >
                    <span className="min-w-0 truncate text-sm text-fg">{l.title}</span>
                    <span className="ml-auto shrink-0 text-xs text-fg-subtle">{hostOf(l.url)}</span>
                  </button>
                </li>
              ))}
              {shown.length === 0 && <li className="px-2 py-1.5 text-sm text-fg-subtle">Nothing matches.</li>}
            </ul>
          </div>
        ))}
    </div>
  )
}
