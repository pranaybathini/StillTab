import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { cn } from '@stilltab/ui'
import type { Aim } from './useAim'

const RADIUS = 52
const KNOB = 18

/**
 * On-screen controls for the aim-and-shoot games: a joystick for direction, a slider for power and a Shoot button.
 * They read and write the same `aim` the drag and the keyboard use, so all three stay in step.
 * `ready` says whether a shot can be taken right now (not while a ball is rolling).
 */
export function AimControls({
  aim,
  onShoot,
  ready,
}: {
  aim: RefObject<Aim>
  onShoot: (angle: number, power: number) => void
  ready: () => boolean
}) {
  const [view, setView] = useState({ angle: aim.current.angle, power: aim.current.power, ready: true })
  const pad = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)

  // Mirror changes made by dragging on the table or by the keyboard.
  useEffect(() => {
    const t = window.setInterval(() => {
      const a = aim.current
      const r = ready()
      setView((v) => (v.angle === a.angle && v.power === a.power && v.ready === r ? v : { angle: a.angle, power: a.power, ready: r }))
    }, 80)
    return () => window.clearInterval(t)
  }, [aim, ready])

  const point = (e: React.PointerEvent) => {
    const r = pad.current!.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    if (Math.hypot(dx, dy) > 6) {
      aim.current.angle = Math.atan2(dy, dx)
      setView((v) => ({ ...v, angle: aim.current.angle }))
    }
  }
  const knobX = Math.cos(view.angle) * (RADIUS - KNOB / 2 - 4)
  const knobY = Math.sin(view.angle) * (RADIUS - KNOB / 2 - 4)
  const pct = Math.round(view.power * 100)
  const degrees = Math.round(((view.angle * 180) / Math.PI + 90 + 360) % 360)

  return (
    <div
      className="flex w-full max-w-[30rem] flex-wrap items-center justify-center gap-x-6 gap-y-3 rounded-[18px] bg-surface-sunken/70 p-3"
      role="group"
      aria-label="Aim controls"
    >
      <div className="grid justify-items-center gap-1">
        <div
          ref={pad}
          role="slider"
          tabIndex={0}
          aria-label="Direction"
          aria-valuemin={0}
          aria-valuemax={359}
          aria-valuenow={degrees}
          aria-valuetext={`${degrees} degrees`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            dragging.current = true
            point(e)
          }}
          onPointerMove={(e) => dragging.current && point(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          onKeyDown={(e) => {
            const step = 0.1
            if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') aim.current.angle -= step
            else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') aim.current.angle += step
            else return
            e.preventDefault()
            e.stopPropagation()
          }}
          className="relative touch-none rounded-full bg-surface-strong/70 shadow-[inset_0_0_0_2px_var(--st-border,rgba(255,255,255,0.15))] outline-none select-none focus-visible:ring-2 focus-visible:ring-accent"
          style={{ width: RADIUS * 2, height: RADIUS * 2 }}
        >
          <span aria-hidden className="absolute top-1 left-1/2 -translate-x-1/2 text-[10px] text-fg-subtle">
            ▲
          </span>
          <span
            aria-hidden
            className="absolute rounded-full bg-accent shadow-md"
            style={{ width: KNOB, height: KNOB, left: RADIUS - KNOB / 2 + knobX, top: RADIUS - KNOB / 2 + knobY }}
          />
          <span aria-hidden className="absolute top-1/2 left-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg-subtle" />
        </div>
        <span className="text-xs text-fg-subtle">Direction</span>
      </div>
      <label className="grid min-w-40 flex-1 gap-1 text-xs text-fg-subtle">
        <span className="flex justify-between">
          <span>Power</span>
          <span className="text-fg tabular-nums">{pct}%</span>
        </span>
        <input
          type="range"
          min={5}
          max={100}
          value={Math.max(5, pct)}
          aria-label="Power"
          onChange={(e) => {
            aim.current.power = Number(e.target.value) / 100
            setView((v) => ({ ...v, power: aim.current.power }))
          }}
          className="w-full accent-[var(--st-accent)]"
        />
      </label>
      <button
        type="button"
        disabled={!view.ready}
        onClick={() => onShoot(aim.current.angle, Math.max(0.06, aim.current.power))}
        className={cn(
          'h-12 min-w-24 rounded-full bg-accent px-6 text-sm font-semibold text-accent-fg transition-opacity',
          !view.ready && 'opacity-40',
        )}
      >
        Shoot
      </button>
    </div>
  )
}
