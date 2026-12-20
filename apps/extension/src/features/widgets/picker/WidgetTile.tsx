import type { PointerEvent } from 'react'
import { Plus } from 'lucide-react'
import { cn } from '@stilltab/ui'
import type { WidgetDef } from '@/features/widgets/registry'

type Props = {
  def: WidgetDef
  on: boolean
  pinned: boolean
  /** Name of another screen that already holds this widget. */
  elsewhere?: string
  onToggle: () => void
  /** For widgets that can appear more than once: add another copy. */
  onAddCopy?: () => void
  /** Dragged and released at a screen point: on the page pins, on the dock unpins. */
  onDropAt: (x: number, y: number) => void
}

/** Widgets that live in the top bar rather than the dock when they are on but not pinned. */
const TOP_BAR: ReadonlySet<string> = new Set(['weather'])

let justDragged = false
/** True for the click that ends a drag, so it is not also taken as a click. */
export const consumeDragClick = () => {
  const was = justDragged
  justDragged = false
  return was
}

/** Pointer drag with our own ghost (no browser drag image, so nothing flies back on release). */
export function startDrag(e: PointerEvent<HTMLElement>, onDropAt: (x: number, y: number) => void) {
  if (e.button !== 0 || !e.isPrimary) return
  // The picker's icon plate, or a dock icon itself.
  const src = e.currentTarget.hasAttribute('data-tile') ? e.currentTarget.querySelector('span') : e.currentTarget
  const x0 = e.clientX
  const y0 = e.clientY
  let ghost: HTMLElement | null = null
  const move = (m: globalThis.PointerEvent) => {
    if (m.pointerId !== e.pointerId) return
    if (!ghost) {
      if (Math.hypot(m.clientX - x0, m.clientY - y0) < 6 || !src) return
      ghost = src.cloneNode(true) as HTMLElement
      ghost.style.cssText =
        'position:fixed;z-index:2147483647;pointer-events:none;left:0;top:0;opacity:.92;box-shadow:0 12px 32px rgb(0 0 0/.35);transform-origin:center;cursor:grabbing'
      document.body.append(ghost)
      document.body.style.cursor = 'grabbing'
    }
    ghost.style.transform = `translate(${m.clientX - 22}px,${m.clientY - 22}px) scale(1.08)`
  }
  const end = (u: globalThis.PointerEvent) => {
    if (u.pointerId !== e.pointerId) return
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', end)
    window.removeEventListener('pointercancel', end)
    if (!ghost) return
    ghost.remove()
    document.body.style.cursor = ''
    justDragged = true
    setTimeout(() => (justDragged = false), 0)
    if (u.type === 'pointerup') onDropAt(u.clientX, u.clientY)
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', end)
  window.addEventListener('pointercancel', end)
}

/** One icon tile: click to turn the widget on or off; drag it onto the page to pin it there, or back onto the dock. */
export function WidgetTile({ def, on, pinned, elsewhere, onToggle, onAddCopy, onDropAt }: Props) {
  const Icon = def.icon
  const caption = elsewhere ? `on ${elsewhere}` : on ? (pinned ? 'on page' : TOP_BAR.has(def.id) ? 'in top bar' : 'in dock') : ''
  return (
    <li className="relative">
      <button
        type="button"
        data-tile
        aria-pressed={on}
        title={def.description}
        onClick={onToggle}
        onPointerDown={(e) => startDrag(e, onDropAt)}
        onClickCapture={(e) => {
          if (justDragged) {
            justDragged = false
            e.preventDefault()
            e.stopPropagation()
          }
        }}
        className="group/tile flex w-full select-none flex-col items-center gap-1 rounded-[14px] px-1 pt-2.5 pb-1.5 transition-[background-color,transform] duration-150 ease-calm hover:bg-surface-hover active:scale-95 motion-reduce:transition-none"
      >
        <span
          className={cn(
            'grid size-11 touch-none place-items-center rounded-[14px] transition-[background-color,transform] duration-200 ease-calm group-hover/tile:-translate-y-0.5 group-hover/tile:scale-105 motion-reduce:transition-none',
            on ? 'bg-accent text-accent-fg' : 'bg-surface-sunken text-fg-muted',
          )}
        >
          <Icon size={20} strokeWidth={1.7} aria-hidden />
        </span>
        <span className="line-clamp-2 min-h-[2.5em] w-full text-center text-xs leading-tight text-fg">{def.title}</span>
        <span className="h-3.5 text-[11px] leading-[14px] text-fg-subtle">{caption}</span>
      </button>
      {onAddCopy && on && (
        <button
          type="button"
          aria-label={`Add another ${def.title}`}
          title={`Add another ${def.title}`}
          onClick={onAddCopy}
          className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-surface-strong text-fg-muted shadow-soft hover:text-fg"
        >
          <Plus size={13} aria-hidden />
        </button>
      )}
    </li>
  )
}
