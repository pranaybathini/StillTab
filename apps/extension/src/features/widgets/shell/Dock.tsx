import { useEffect, useCallback, useRef, useState, type RefObject } from 'react'
import { LayoutGrid, Plus, Search, Gamepad2, Settings2, X } from 'lucide-react'
import {
  allPinned,
  createUndoStack,
  dockWidgets,
  formatDuration,
  fromRect,
  type DockAlign,
  type DockPosition,
  type WidgetId,
} from '@stilltab/core'
import { cn, Dialog, useDismiss } from '@stilltab/ui'
import { useToast } from '@/shared/toast/toastStore'
import { useWorkspace } from '@/state/store'
import { useProfiles } from '@/shared/platform/profilesStorage'
import { useCanvas } from './canvasStore'
import { useWidgetCatalogue } from '@/features/widgets/registry'
import { useFocusRemaining } from '@/features/widgets/focus/useFocusRemaining'
import { WidgetFrame } from './WidgetFrame'
import { useRevealed } from './useRevealed'
import { WidgetPicker } from '@/features/widgets/picker/WidgetPicker'
import { consumeDragClick, startDrag } from '@/features/widgets/picker/WidgetTile'
import { dropWidget } from '@/features/widgets/picker/dropPin'
import { WidgetBuilder } from '@/features/widgets/builder/WidgetBuilder'
import { WebsiteBuilder } from '@/features/widgets/builder/WebsiteBuilder'
import { ScreenDots } from '@/features/screens/ScreenDots'
import { QuickSwitch } from '@/features/profiles/QuickSwitch'

type Props = {
  open: WidgetId | null
  setOpen: (id: WidgetId | null) => void
  /** The widget picker popover; held by the app so the page knows something is open. */
  picker: boolean
  setPicker: (open: boolean) => void
  onCustomise: (tab?: 'profiles') => void
  /** Opens the command palette (Ctrl/Cmd+K). */
  onSearch: () => void
  onGames: () => void
  pinnedVisible: boolean
  /** The dock's footprint; stays put while the dock is slid away, so the canvas keeps clear of it. */
  zoneRef: RefObject<HTMLDivElement | null>
}

/** Enabled widgets that are not pinned to the page get an icon in the dock; the rest sit behind the picker. */
const MAX_CHIPS = 8

const roundBase =
  'st-canvas-text shrink-0 rounded-full text-canvas-muted transition-[background-color,color,transform] duration-200 ease-calm hover:bg-canvas-chip-hover hover:text-canvas active:scale-90 motion-reduce:transition-none'
const round = `${roundBase} grid size-9 place-items-center`
/** A chip that also shows text (the live focus timer, "+N"): icon and text side by side, one 36px row. */
const wide = `${roundBase} inline-flex h-9 min-w-9 items-center justify-center gap-1.5 whitespace-nowrap px-3`

/** The two action buttons beside the dock: their own frosted circles, the same height as the dock. */
const circle =
  'st-canvas-text grid size-11 shrink-0 place-items-center rounded-full bg-canvas-chip text-canvas-muted shadow-[inset_0_0_0_1px_var(--st-canvas-line)] backdrop-blur-xl transition-[background-color,color,transform] duration-200 ease-calm hover:bg-canvas-chip-hover hover:text-canvas active:scale-95 motion-reduce:transition-none'
const circleOn = 'bg-accent text-accent-fg [text-shadow:none] hover:bg-accent hover:text-accent-fg'

/** Sheets open toward the page, aligned with the dock's edge (centred when the dock is). */
const SHEET: Record<DockPosition, Record<DockAlign, string>> = {
  bottom: {
    left: 'left-0 origin-bottom-left',
    center: 'left-1/2 -translate-x-1/2 origin-bottom',
    right: 'right-0 origin-bottom-right',
  },
  top: {
    left: 'left-0 origin-top-left',
    center: 'left-1/2 -translate-x-1/2 origin-top',
    right: 'right-0 origin-top-right',
  },
}

/**
 * A compact bar with Customise, an icon for each widget that is on but not pinned to the page, and Profiles, and beside it two circles: "+" (build a new
 * widget) and the widget picker. Everything sits at the dock's position and alignment; the screen dots are
 * their own element at the bottom of the page. One widget (or the picker) opens at a time, as a popover toward the page.
 */
export function Dock({ open, setOpen, picker, setPicker, onCustomise, onSearch, onGames, pinnedVisible, zoneRef }: Props) {
  const showGameRoom = useWorkspace((s) => s.showGameRoom)
  const { position, align, autoHide } = useWorkspace((s) => s.dock)
  const ref = useRef<HTMLDivElement>(null)
  const catalogue = useWidgetCatalogue()
  const enabled = useWorkspace((s) => s.enabled)
  const pinned = useWorkspace((s) => s.pinned)
  const focus = useWorkspace((s) => s.focus)
  const remaining = useFocusRemaining()
  const unplaced = useCanvas((s) => s.unplaced)
  const pinnedIds = allPinned(pinned)
  const enablePin = useWorkspace((s) => s.enablePin)
  const removeWidget = useWorkspace((s) => s.removeWidget)
  const toast = useToast((s) => s.show)
  const screens = useWorkspace((s) => s.screens)
  // Every widget on this screen, or on none, has an icon here (weather lives in the top bar; widgets on another
  // screen show in that screen's dock). On a wide screen a click puts it on the page, or points to it there; on a
  // narrow one it opens as a sheet.
  const items = dockWidgets({ enabled, screens })
  const onPage = (id: WidgetId) => pinnedVisible && pinnedIds.includes(id) && !unplaced.includes(id)
  // The canvas only finds out a new widget does not fit after laying it out: then open it here, so the first click
  // always shows something. Only just after the click, so a later window resize never opens a sheet by itself.
  const justPinned = useRef<WidgetId | null>(null)
  useEffect(() => {
    const id = justPinned.current
    if (!id || !unplaced.includes(id)) return
    justPinned.current = null
    setOpen(id)
  }, [unplaced, setOpen])
  const activate = (id: WidgetId) => {
    justPinned.current = null
    setPicker(false)
    if (!pinnedVisible || unplaced.includes(id)) return setOpen(open === id ? null : id)
    setOpen(null)
    if (!pinnedIds.includes(id)) {
      enablePin(id)
      justPinned.current = id
      window.setTimeout(() => justPinned.current === id && (justPinned.current = null), 900)
    }
    useCanvas.setState({ raised: id, flash: id })
    window.setTimeout(() => useCanvas.getState().flash === id && useCanvas.setState({ flash: undefined }), 900)
  }
  // Removing several widgets in a row keeps an Undo for each, newest first.
  const undos = useRef(createUndoStack()).current
  // An Undo belongs to the profile it was made in: after switching, it must not put a widget into the other one.
  const profileId = useProfiles((s) => s.index?.activeId)
  const lastProfile = useRef(profileId)
  useEffect(() => {
    if (lastProfile.current === profileId) return
    lastProfile.current = profileId
    if (undos.size() === 0) return
    undos.clear()
    useToast.getState().dismiss()
  }, [profileId, undos])
  const offerUndo = (step: { label: string }) =>
    toast({
      message: `Removed ${step.label}`,
      action: {
        label: 'Undo',
        run: () => {
          const next = undos.undo()
          if (next) offerUndo(next)
        },
      },
      onExpire: undos.clear,
    })
  const remove = (id: WidgetId, title: string) => {
    if (open === id) setOpen(null)
    const { placed, size } = useCanvas.getState()
    const spot = placed[id]
    const undo = removeWidget(id)
    const run = () => {
      undo()
      // A widget never moved by hand has no saved spot: keep it where it was seen, not wherever auto-placing lands now.
      const { placements, setPlacement } = useWorkspace.getState()
      if (spot && !placements[id]) setPlacement(id, fromRect(spot, size, true))
    }
    offerUndo(undos.push({ label: title, run }))
  }
  const chips = items.slice(0, MAX_CHIPS)
  const more = items.length - chips.length
  // The widget builder opens in a dialog that owns Escape and outside clicks while it is up.
  const [builder, setBuilder] = useState<{ id?: string } | null>(null)
  const close = useCallback(() => {
    setOpen(null)
    setPicker(false)
  }, [setOpen, setPicker])
  useDismiss(ref, close, (open !== null || picker) && !builder)
  const shown = useRevealed(autoHide, position, open !== null || picker, zoneRef)
  const top = position === 'top'

  const popover = cn('st-anim-rise absolute z-30', top ? 'top-[calc(100%+12px)]' : 'bottom-[calc(100%+12px)]', SHEET[position][align])

  return (
    <div ref={zoneRef} className="relative">
      <div
        ref={ref}
        className={cn(
          'relative flex flex-col items-end transition-[transform,opacity] duration-300 ease-calm motion-reduce:transition-none',
          !shown && (top ? '-translate-y-[calc(100%+var(--st-edge))]' : 'translate-y-[calc(100%+var(--st-edge))]'),
          !shown && 'opacity-0',
        )}
      >
        {open && (
          <div className={cn(popover, 'w-[min(22rem,calc(100vw-2*var(--st-edge)))]')}>
            <WidgetFrame
              id={open}
              variant="sheet"
              onClose={close}
              className="st-surface-solid st-scroll max-h-[min(36rem,calc(100vh-9rem))] overflow-y-auto"
            />
          </div>
        )}
        {picker && (
          <div className={cn(popover, 'st-surface st-surface-solid w-[min(24rem,calc(100vw-2*var(--st-edge)))] p-4')}>
            <WidgetPicker canvasOn={pinnedVisible} onBuild={(id) => setBuilder({ id })} />
          </div>
        )}
        <div className={cn('flex items-center gap-2 max-sm:flex-wrap', align === 'right' && 'flex-row-reverse')}>
          <nav
            aria-label="Dock"
            data-dock
            // The blur makes the bar its own layer, which traps the profile menu: lift the bar over the widgets while it is open.
            className="relative flex items-center gap-1 rounded-full bg-canvas-chip p-1 shadow-[inset_0_0_0_1px_var(--st-canvas-line)] backdrop-blur-xl has-[[role=listbox]]:z-30"
          >
            {chips.map((id) => {
              const def = catalogue.get(id)
              if (!def) return null
              const Icon = def.icon
              const isOpen = open === id
              const live = id === 'focus' && focus.status !== 'idle'
              return (
                <span key={id} className="group/chip relative flex">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-label={onPage(id) ? `${def.title} (on the page)` : def.title}
                    title={pinnedVisible ? `${def.title}: click to put it on the page, or drag it there` : def.title}
                    onPointerDown={(e) => pinnedVisible && startDrag(e, (x, y) => dropWidget(id, x, y))}
                    onClick={() => !consumeDragClick() && activate(id)}
                    onKeyDown={(e) => e.key === 'Delete' && remove(id, def.title)}
                    className={cn(
                      'relative touch-none',
                      live ? wide : round,
                      live && 'text-sm font-medium tabular-nums',
                      isOpen && 'bg-accent text-accent-fg [text-shadow:none] hover:bg-accent hover:text-accent-fg',
                    )}
                  >
                    <Icon size={16} strokeWidth={1.8} aria-hidden />
                    {onPage(id) && (
                      <span aria-hidden className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-current opacity-60" />
                    )}
                    {live && <span>{formatDuration(remaining)}</span>}
                    {live && <span className="sr-only">remaining in focus session</span>}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${def.title}`}
                    title={`Remove ${def.title}`}
                    onClick={() => remove(id, def.title)}
                    // Shows after a short pause, so moving along the dock does not flash a button over every icon.
                    className={cn(
                      'absolute -top-3 -right-1.5 z-10 grid size-5 place-items-center rounded-full bg-surface-strong text-fg-muted opacity-0 shadow-soft transition-opacity duration-150 [text-shadow:none] group-hover/chip:opacity-100 group-hover/chip:delay-300 hover:text-fg focus-visible:opacity-100',
                      // Touch has no hover: the button waits until the icon is tapped open, then offers removal.
                      'pointer-coarse:size-7',
                      isOpen ? 'pointer-coarse:opacity-100' : 'pointer-coarse:pointer-events-none pointer-coarse:opacity-0',
                    )}
                  >
                    <X size={11} strokeWidth={2.4} aria-hidden />
                  </button>
                </span>
              )
            })}
            {more > 0 && (
              <button
                type="button"
                aria-label={`${more} more widget${more === 1 ? '' : 's'}`}
                title={`${more} more in Widgets`}
                onClick={() => {
                  setOpen(null)
                  setPicker(true)
                }}
                className={cn(wide, 'px-2.5 text-xs tabular-nums')}
              >
                +{more}
              </button>
            )}
            <QuickSwitch up={!top} anchor={align === 'left' ? 'left' : 'right'} onManage={() => onCustomise('profiles')} />
          </nav>
          <div className="flex items-center gap-2" role="group" aria-label="Widgets">
            <button
              type="button"
              onClick={() => {
                close()
                onSearch()
              }}
              aria-label="Search and commands"
              title="Search and commands (Ctrl/Cmd+K)"
              className={circle}
            >
              <Search size={17} strokeWidth={1.8} />
            </button>
            {showGameRoom && <button
              type="button"
              onClick={() => {
                close()
                onGames()
              }}
              aria-label="Game room"
              title="Game room"
              className={circle}
            >
              <Gamepad2 size={17} strokeWidth={1.8} />
            </button>}
            <button type="button" onClick={() => onCustomise()} aria-label="Settings" title="Settings" className={circle}>
              <Settings2 size={17} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              aria-label="Add a website"
              title="Add a website"
              onClick={() => {
                close()
                setBuilder({})
              }}
              className={circle}
            >
              <Plus size={18} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              aria-expanded={picker}
              aria-label="Widgets"
              title="Widgets"
              onClick={() => {
                setOpen(null)
                setPicker(!picker)
              }}
              className={cn(circle, picker && circleOn)}
            >
              <LayoutGrid size={17} strokeWidth={1.8} />
            </button>
          </div>
        </div>
        <Dialog open={!!builder} onClose={() => setBuilder(null)} title={builder?.id ? 'Edit widget' : 'Add a website'}>
          <div className="st-scroll -mx-1 max-h-[70vh] overflow-y-auto px-1">
            {!builder?.id ? (
              <WebsiteBuilder onDone={() => setBuilder(null)} />
            ) : (
              <WidgetBuilder editId={builder?.id} onDone={() => setBuilder(null)} />
            )}
          </div>
        </Dialog>
      </div>
      <ScreenDots />
      {!shown && (
        <span
          aria-hidden
          className={cn(
            'pointer-events-none absolute left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-canvas-line',
            top ? 'top-0' : 'bottom-0',
          )}
        />
      )}
    </div>
  )
}
