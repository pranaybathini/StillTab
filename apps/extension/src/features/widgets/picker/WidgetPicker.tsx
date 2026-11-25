import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowLeft, LayoutDashboard, Plus, Search, UserPen } from 'lucide-react'
import { allPinned, isMultiWidget, MAX_CUSTOM_WIDGETS, screenOfWidget, type WidgetId } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { useWidgetCatalogue } from '@/features/widgets/registry'
import { CustomWidgetsSection } from '@/features/widgets/builder/CustomWidgetsSection'
import { useWorkspace } from '@/state/store'
import { matchesQuery } from './filter'
import { WidgetTile } from './WidgetTile'
import { dropWidget } from './dropPin'
import { arrangeable, arrangeWidgets } from '@/features/widgets/shell/arrange'

const COLS = 4

type Props = {
  /** Pinning to the page only exists on windows wide enough for the canvas. */
  canvasOn: boolean
  /** Open the builder; with an id, edit that widget. */
  onBuild: (id?: string) => void
}

/** Popover grid of every widget: toggle, pin, search, create. Arrow keys move between tiles. */
export function WidgetPicker({ canvasOn, onBuild }: Props) {
  const catalogue = useWidgetCatalogue()
  const enabled = useWorkspace((s) => s.enabled)
  const pinned = useWorkspace((s) => s.pinned)
  const screens = useWorkspace((s) => s.screens)
  const custom = useWorkspace((s) => s.customWidgets.length)
  const toggleWidget = useWorkspace((s) => s.toggleWidget)
  const enablePin = useWorkspace((s) => s.enablePin)
  const addCopy = useWorkspace((s) => s.addCopy)
  // Turning a widget on also puts it on the page (it shows in the dock too); weather lives in the top bar.
  const toggle = (id: WidgetId) => (!enabled.includes(id) && canvasOn && id !== 'weather' ? enablePin(id) : toggleWidget(id))
  const [query, setQuery] = useState('')
  const [view, setView] = useState<'grid' | 'mine'>('grid')
  const search = useRef<HTMLInputElement>(null)
  const grid = useRef<HTMLUListElement>(null)
  const pinnedIds = allPinned(pinned)

  useEffect(() => {
    if (view === 'grid') search.current?.focus()
  }, [view])

  // Deleting the last custom widget leaves nothing to manage.
  useEffect(() => {
    if (custom === 0) setView('grid')
  }, [custom])

  const shown = catalogue.ids.filter((id) => {
    const d = catalogue.get(id)
    return d && matchesQuery(query, d.title, d.description)
  })
  const full = custom >= MAX_CUSTOM_WIDGETS

  const tiles = () => [...(grid.current?.querySelectorAll<HTMLButtonElement>('[data-tile]') ?? [])]
  const onGridKey = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS }[e.key]
    const all = tiles()
    const at = all.indexOf(e.target as HTMLButtonElement)
    if (at < 0 || (step === undefined && e.key !== 'Home' && e.key !== 'End')) return
    e.preventDefault()
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : at + (step ?? 0)
    if (to >= all.length && e.key === 'ArrowDown') search.current?.focus()
    else all[Math.max(0, Math.min(all.length - 1, to))]?.focus()
  }
  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (shown[0]) toggle(shown[0])
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      tiles().at(-1)?.focus()
    }
  }
  // Escape inside a confirmation dialog belongs to the dialog; Escape in "Your widgets" goes back first.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    if ((e.target as Element).closest('dialog')) e.nativeEvent.stopPropagation()
    else if (view === 'mine') {
      e.nativeEvent.stopPropagation()
      setView('grid')
    }
  }

  return (
    <div role="group" aria-label="Widgets" data-widget-picker onKeyDown={onKeyDown} className="grid gap-3">
      {view === 'mine' ? (
        <>
          <button
            type="button"
            onClick={() => setView('grid')}
            className="-ml-1 flex w-fit items-center gap-1.5 rounded-full px-2 py-1 text-sm text-fg-muted hover:bg-surface-hover hover:text-fg"
          >
            <ArrowLeft size={14} aria-hidden /> Widgets
          </button>
          <CustomWidgetsSection onEdit={onBuild} />
        </>
      ) : (
        <>
          <header className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-fg">Widgets</h2>
            <div className="flex items-center gap-1">
              {canvasOn && pinnedIds.length > 1 && (
                <button
                  type="button"
                  title="Tidy the widgets on this screen"
                  onClick={() => {
                    if (arrangeable() > 1) arrangeWidgets()
                  }}
                  className="flex items-center gap-1.5 rounded-full px-2 py-1 text-sm text-fg-muted hover:bg-surface-hover hover:text-fg"
                >
                  <LayoutDashboard size={14} aria-hidden /> Auto-arrange
                </button>
              )}
              {custom > 0 && (
                <button
                  type="button"
                  onClick={() => setView('mine')}
                  className="flex items-center gap-1.5 rounded-full px-2 py-1 text-sm text-fg-muted hover:bg-surface-hover hover:text-fg"
                >
                  <UserPen size={14} aria-hidden /> Your widgets
                </button>
              )}
            </div>
          </header>
          <ul
            ref={grid}
            onKeyDown={onGridKey}
            className="st-scroll -mx-1 grid max-h-[min(22rem,calc(100vh-16rem))] grid-cols-4 content-start overflow-y-auto"
          >
            {shown.map((id) => {
              const def = catalogue.get(id)
              if (!def) return null
              const on = enabled.includes(id)
              return (
                <WidgetTile
                  key={id}
                  def={def}
                  on={on}
                  pinned={pinnedIds.includes(id)}
                  elsewhere={screenOfWidget({ screens }, id)?.name}
                  onToggle={() => toggle(id)}
                  onAddCopy={isMultiWidget(id) ? () => addCopy(id) : undefined}
                  onDropAt={(x, y) => {
                    if (canvasOn && id !== 'weather') dropWidget(id, x, y)
                  }}
                />
              )
            })}
            {!query.trim() && (
              <li>
                <button
                  type="button"
                  data-tile
                  disabled={full}
                  title={full ? `Limit of ${MAX_CUSTOM_WIDGETS} widgets reached` : 'Build a widget of your own'}
                  onClick={() => onBuild()}
                  className="flex w-full flex-col items-center gap-1 rounded-[14px] px-1 pt-2.5 pb-1.5 transition-colors hover:bg-surface-hover disabled:opacity-40 disabled:pointer-events-none"
                >
                  <span className="grid size-11 place-items-center rounded-[14px] border border-dashed border-line-strong text-fg-muted">
                    <Plus size={20} aria-hidden />
                  </span>
                  <span className="line-clamp-2 w-full text-center text-xs leading-tight text-fg">Create widget</span>
                  <span className="h-3.5" />
                </button>
              </li>
            )}
          </ul>
          {shown.length === 0 && <p className="py-4 text-center text-sm text-fg-muted">No widget matches “{query.trim()}”.</p>}
          <label className="flex h-10 items-center gap-2 rounded-full bg-surface-sunken px-3.5 text-fg-muted focus-within:ring-2 focus-within:ring-accent">
            <Search size={15} aria-hidden />
            <span className="sr-only">Search widgets</span>
            <input
              ref={search}
              type="search"
              value={query}
              placeholder="Search"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onSearchKey}
              className={cn('min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-fg-subtle')}
            />
          </label>
        </>
      )}
    </div>
  )
}
