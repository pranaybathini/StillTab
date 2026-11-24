import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Search as SearchIcon } from 'lucide-react'
import { hostOf, normaliseUrl, type SearchEngine } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { browserSearch, hasBrowserSearch } from '@/shared/platform/search'

export const ENGINES: Record<SearchEngine, { label: string; url: (q: string) => string }> = {
  google: { label: 'Google', url: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}` },
  duckduckgo: { label: 'DuckDuckGo', url: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}` },
  bing: { label: 'Bing', url: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}` },
  ecosia: { label: 'Ecosia', url: (q) => `https://www.ecosia.org/search?q=${encodeURIComponent(q)}` },
}

type Suggestion = { id: string; kind: 'shortcut' | 'url' | 'search'; label: string; detail: string; href: string }

const viaBrowser = hasBrowserSearch()

const looksLikeUrl = (q: string) => /^\S+\.[a-z]{2,}(\/\S*)?$/i.test(q.trim()) || /^https?:\/\//i.test(q.trim())

export function Search() {
  const engine = useWorkspace((s) => s.searchEngine)
  const shortcuts = useWorkspace((s) => s.shortcuts)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  // "/" focuses search from anywhere, unless the user is already typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      const typing = t.closest('input, textarea, [contenteditable="true"]')
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const suggestions = useMemo<Suggestion[]>(() => {
    const term = q.trim()
    if (!term) return []
    const lower = term.toLowerCase()
    const list: Suggestion[] = []
    if (looksLikeUrl(term)) {
      const href = normaliseUrl(term)
      if (href) list.push({ id: 'url', kind: 'url', label: hostOf(href), detail: 'Go to site', href })
    }
    shortcuts
      .filter((s) => s.title.toLowerCase().includes(lower) || hostOf(s.url).includes(lower))
      .slice(0, 3)
      .forEach((s) => list.push({ id: s.id, kind: 'shortcut', label: s.title, detail: hostOf(s.url), href: s.url }))
    list.push({
      id: 'search',
      kind: 'search',
      label: term,
      detail: viaBrowser ? 'Search the web' : `Search ${ENGINES[engine].label}`,
      href: viaBrowser ? '' : ENGINES[engine].url(term),
    })
    return list
  }, [q, shortcuts, engine])

  useEffect(() => setActive(0), [q])

  const go = (s: Suggestion | undefined) => {
    if (!s) return
    if (s.kind === 'search' && viaBrowser) void browserSearch(s.label)
    else window.location.assign(s.href)
  }

  const showList = open && suggestions.length > 0

  return (
    <div ref={wrapRef} className="relative w-full max-w-[34rem]">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          go(suggestions[active])
        }}
        className={cn(
          'group flex h-12 items-center gap-3 rounded-full px-5 backdrop-blur-xl transition-[background-color,box-shadow] duration-200 ease-calm',
          'bg-canvas-chip hover:bg-canvas-chip-hover focus-within:bg-canvas-chip-hover',
          'shadow-[inset_0_0_0_1px_var(--st-canvas-line)]',
        )}
      >
        <SearchIcon size={18} className="shrink-0 text-canvas-muted" aria-hidden />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={(e) => {
            if (!wrapRef.current?.contains(e.relatedTarget as Node)) setOpen(false)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((i) => Math.min(i + 1, suggestions.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((i) => Math.max(i - 1, 0))
            } else if (e.key === 'Escape') {
              if (q) setQ('')
              else inputRef.current?.blur()
            }
          }}
          placeholder={viaBrowser ? 'Search the web or type a site' : `Search ${ENGINES[engine].label} or type a site`}
          aria-label="Search the web"
          aria-expanded={showList}
          aria-controls="search-suggestions"
          aria-activedescendant={showList ? `sugg-${suggestions[active]?.id}` : undefined}
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          className="h-full w-full bg-transparent text-md text-canvas placeholder:text-canvas-subtle outline-none focus-visible:outline-none"
        />
        <kbd className="hidden rounded-md px-1.5 text-xs text-canvas-subtle shadow-[inset_0_0_0_1px_var(--st-canvas-line)] group-focus-within:hidden sm:block">
          /
        </kbd>
      </form>

      {showList && (
        <ul
          id="search-suggestions"
          role="listbox"
          className="st-surface st-surface-solid st-anim-rise absolute inset-x-0 top-[calc(100%+8px)] z-30 overflow-hidden p-1.5"
        >
          {suggestions.map((s, i) => (
            <li key={s.id} id={`sugg-${s.id}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                tabIndex={-1}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(s)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors duration-100',
                  i === active ? 'bg-surface-hover' : '',
                )}
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-sunken text-fg-muted">
                  {s.kind === 'search' ? <SearchIcon size={14} /> : <ArrowUpRight size={14} />}
                </span>
                <span className="min-w-0 flex-1 truncate text-base text-fg">{s.label}</span>
                <span className="shrink-0 text-sm text-fg-subtle">{s.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
