import { useRef } from 'react'
import type { PointerEvent } from 'react'
import { useKeys } from './useCanvasLoop'

export type Aim = { angle: number; power: number; active: boolean }

/**
 * Slingshot aiming for pool, golf and bowling. Drag away from where you want the ball to go; how far you drag is the power.
 * Release to shoot. From the keyboard: Left and Right turn, Up and Down change power, Space or Enter shoots.
 * `fromWorld` converts a pointer event into world units; `maxPull` is the drag length (world units) that means full power.
 */
export const useAim = ({
  enabled,
  paused,
  startAngle,
  maxPull,
  fromWorld,
  onShoot,
}: {
  enabled: boolean
  paused: boolean
  startAngle: number
  maxPull: number
  fromWorld: (e: PointerEvent<HTMLCanvasElement>) => { x: number; y: number }
  onShoot: (angle: number, power: number) => void
}) => {
  const aim = useRef<Aim>({ angle: startAngle, power: 0.5, active: false })
  const start = useRef<{ x: number; y: number } | null>(null)
  const keys = useKeys(!paused)

  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!enabled || paused) return
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = fromWorld(e)
    aim.current.active = true
    aim.current.power = 0
  }
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const s = start.current
    if (!s) return
    const p = fromWorld(e)
    const dx = s.x - p.x
    const dy = s.y - p.y
    const pull = Math.hypot(dx, dy)
    if (pull > 4) aim.current.angle = Math.atan2(dy, dx)
    aim.current.power = Math.min(1, pull / maxPull)
  }
  const up = () => {
    if (!start.current) return
    start.current = null
    const a = aim.current
    if (enabled && !paused && a.power > 0.06) onShoot(a.angle, a.power)
    a.power = 0.5
  }
  const cancel = () => {
    start.current = null
  }

  /** Call every frame. Handles the keyboard. */
  const tick = (dt: number) => {
    const a = aim.current
    if (!enabled || paused) return
    if (keys.held('ArrowLeft', 'a')) a.angle -= 1.6 * dt
    if (keys.held('ArrowRight', 'd')) a.angle += 1.6 * dt
    if (keys.held('ArrowUp', 'w')) a.power = Math.min(1, a.power + 0.8 * dt)
    if (keys.held('ArrowDown', 's')) a.power = Math.max(0.05, a.power - 0.8 * dt)
    if (keys.tapped(' ', 'Enter')) onShoot(a.angle, Math.max(0.06, a.power))
    a.active = enabled
  }

  return { aim, tick, handlers: { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: cancel } }
}

/** Pointer position in world units for a canvas that shows `w` × `h` world units. */
export const worldPoint = (e: PointerEvent<HTMLCanvasElement>, w: number, h: number) => {
  const r = e.currentTarget.getBoundingClientRect()
  return { x: ((e.clientX - r.left) / r.width) * w, y: ((e.clientY - r.top) / r.height) * h }
}
