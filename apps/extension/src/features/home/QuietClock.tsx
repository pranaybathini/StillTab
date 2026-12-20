import { useRef, useState, type PointerEvent } from 'react'
import { useWorkspace } from '@/state/store'
import { Clock } from './Clock'

type Point = { x: number; y: number }
const clamp = (v: number) => Math.max(0, Math.min(1, v))

/** Fractions of available travel keep the clock on screen as its size or the window changes. */
export function QuietClock({ openLayout }: { openLayout: () => void }) {
  const saved = useWorkspace((s) => s.quietClock)
  const set = useWorkspace((s) => s.set)
  const [preview, setPreview] = useState<Point | null>(null)
  const drag = useRef<{ id: number; x: number; y: number; start: Point } | null>(null)
  const moved = useRef(false)
  const { x, y } = preview ?? saved

  const position = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!moved.current && Math.hypot(dx, dy) < 5) return
    moved.current = true
    const el = e.currentTarget
    const frame = el.parentElement!.parentElement!
    return {
      x: clamp(d.start.x + dx / Math.max(1, frame.clientWidth - el.offsetWidth)),
      y: clamp(d.start.y + dy / Math.max(1, frame.clientHeight - el.offsetHeight)),
    }
  }

  return (
    <div className="pointer-events-none absolute inset-3">
      <div
        className="absolute w-max max-w-full"
        style={{ left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(${-x * 100}%, ${-y * 100}%)` }}
      >
        <Clock bare />
        <button
          type="button"
          data-no-swipe
          aria-label="Open layout settings. Drag or use arrow keys to move the clock."
          title="Drag to move · Click for layout settings"
          className="pointer-events-auto absolute inset-0 touch-none cursor-grab rounded-tile select-none active:cursor-grabbing"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            moved.current = false
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: saved }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            const next = position(e)
            if (next) setPreview(next)
          }}
          onPointerUp={(e) => {
            const next = position(e)
            if (next) set('quietClock', next)
          }}
          onLostPointerCapture={(e) => {
            if (e.pointerId !== drag.current?.id) return
            drag.current = null
            setPreview(null)
          }}
          onClick={(e) => {
            if (!moved.current || e.detail === 0) openLayout()
          }}
          onKeyDown={(e) => {
            const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
            const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
            if (!dx && !dy) return
            e.preventDefault()
            const step = e.shiftKey ? 0.1 : 0.01
            set('quietClock', { x: clamp(x + dx * step), y: clamp(y + dy * step) })
          }}
        />
      </div>
    </div>
  )
}
