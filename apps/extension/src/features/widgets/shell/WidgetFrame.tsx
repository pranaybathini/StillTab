import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { GripVertical, Pin, PinOff, X } from 'lucide-react'
import { allPinned, type WidgetId } from '@stilltab/core'
import { useWidgetCatalogue } from '@/features/widgets/registry'
import { useWorkspace } from '@/state/store'
import { cn, IconButton } from '@stilltab/ui'
import { WidgetBoundary } from './WidgetBoundary'
import { WidgetIdContext } from '@/features/widgets/runtime/widgetId'

type Props = {
  id: WidgetId
  /** 'sheet' opens from the dock; 'pinned' sits in a column; 'canvas' is placed freely. */
  variant: 'sheet' | 'pinned' | 'canvas'
  onClose?: () => void
  className?: string
  /** Pinned widgets get a handle for dragging (and arrow-key moving). */
  grip?: { onPointerDown: (e: PointerEvent) => void; onKeyDown: (e: KeyboardEvent) => void }
  /** An extra header button (for example, return a placed widget to its column). */
  action?: { label: string; icon: ReactNode; run: () => void }
  /** A second one, shown first. */
  shortcut?: { label: string; icon: ReactNode; run: () => void }
}

/** The one container every widget renders inside — same header, padding and actions everywhere. */
export function WidgetFrame({ id, variant, onClose, className, grip, action, shortcut }: Props) {
  const def = useWidgetCatalogue().get(id)
  const pinned = useWorkspace((s) => allPinned(s.pinned).includes(id))
  const togglePinned = useWorkspace((s) => s.togglePinned)
  if (!def) return null
  const { Component } = def

  return (
    <section
      aria-label={def.title}
      // A swipe over a widget belongs to it: it never changes the screen or profile.
      data-no-swipe
      className={cn('st-surface st-widget grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-4 p-5', className)}
    >
      <header
        className={cn(
          '-mt-1 -mr-2 flex min-w-0 items-center justify-between gap-2',
          grip && 'touch-none cursor-grab select-none active:cursor-grabbing',
        )}
        onPointerDown={(e) => {
          if (!(e.target as Element).closest('button')) grip?.onPointerDown(e)
        }}
      >
        <div className="flex min-w-0 items-center gap-1">
          {grip && (
            <button
              type="button"
              aria-label={`Move ${def.title}. Drag anywhere outside the clock area. Arrow keys move it, Alt+Shift+Arrow resizes it.`}
              title="Drag to move"
              data-grip
              onPointerDown={grip.onPointerDown}
              onKeyDown={grip.onKeyDown}
              className="-ml-2 grid size-7 shrink-0 cursor-grab place-items-center rounded-md text-fg-subtle hover:bg-surface-hover hover:text-fg active:cursor-grabbing"
            >
              <GripVertical size={15} />
            </button>
          )}
          <h2 className="truncate text-base font-semibold text-fg">{def.title}</h2>
        </div>
        <div className="flex shrink-0 items-center">
          {shortcut && (
            <IconButton size="sm" label={shortcut.label} onClick={shortcut.run}>
              {shortcut.icon}
            </IconButton>
          )}
          {action && (
            <IconButton size="sm" label={action.label} onClick={action.run}>
              {action.icon}
            </IconButton>
          )}
          <IconButton
            size="sm"
            label={pinned ? 'Unpin from page' : 'Pin to page'}
            onClick={() => {
              togglePinned(id)
              if (variant === 'sheet') onClose?.()
            }}
            className="hidden xl:inline-grid"
          >
            {pinned ? <PinOff size={14} /> : <Pin size={14} />}
          </IconButton>
          {onClose && (
            <IconButton size="sm" label="Close" onClick={onClose}>
              <X size={15} />
            </IconButton>
          )}
        </div>
      </header>
      <WidgetBoundary name={def.title}>
        {/* Fills the space a resized widget is given; widgets that can use it (Web page, Calculator) stretch with h-full. */}
        <div className="h-full min-h-0">
          <WidgetIdContext.Provider value={id}>
            <Component />
          </WidgetIdContext.Provider>
        </div>
      </WidgetBoundary>
    </section>
  )
}
