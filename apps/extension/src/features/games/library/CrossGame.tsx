import { useRef, useState } from 'react'
import { arcade, games } from '@stilltab/core'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { CanvasStage } from './shared/CanvasStage'
import { useCanvasLoop, useKeys } from './shared/useCanvasLoop'

const { cross } = games
const T = 40
const W = cross.COLS * T
const ROWS = 11
const H = ROWS * T
const CAR = ['#e0685a', '#6fc1d6', '#e6cf6b', '#d98fa8', '#8e6fd0', '#e8a65a']
const MESSAGE = {
  car: 'Squashed by a car.',
  water: 'Splash! You need a log.',
  edge: 'Swept off the edge.',
  chase: 'Too slow. Keep moving!',
  '': '',
} as const

export default function CrossGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const par = arcade.gameMeta('cross')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const g = useRef(cross.init(seed, difficulty))
  const keys = useKeys(!paused)
  const cam = useRef(0)
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const queued = useRef<'up' | 'down' | 'left' | 'right' | null>(null)
  const [live, setLive] = useState(false)
  const [info, setInfo] = useState({ score: 0, cause: '' as keyof typeof MESSAGE })
  const ended = useRef(false)

  const dirNow = (): 'up' | 'down' | 'left' | 'right' | null => {
    if (queued.current) {
      const q = queued.current
      queued.current = null
      return q
    }
    if (keys.tapped('ArrowUp', 'w')) return 'up'
    if (keys.tapped('ArrowDown', 's')) return 'down'
    if (keys.tapped('ArrowLeft', 'a')) return 'left'
    if (keys.tapped('ArrowRight', 'd')) return 'right'
    return null
  }

  const update = (dt: number) => {
    const d = dirNow()
    if (d && !live) setLive(true)
    if (!live) return
    let s = g.current
    if (d) s = cross.hop(s, d)
    s = cross.step(s, dt)
    g.current = s
    cam.current += (s.row - 3 - cam.current) * Math.min(1, dt * 6)
    if (s.best !== info.score || s.cause !== info.cause) setInfo({ score: s.best, cause: s.cause })
    if (!s.alive && !ended.current) {
      ended.current = true
      window.setTimeout(() => onFinish({ outcome: s.best >= par ? 'win' : 'loss', score: s.best }), 900)
    }
  }

  const canvas = useCanvasLoop({
    width: W,
    height: H,
    paused,
    update,
    draw: (ctx, pal) => {
      const s = g.current
      ctx.clearRect(0, 0, W, H)
      const top = Math.floor(cam.current) + ROWS + 1
      for (let i = Math.floor(cam.current) - 1; i <= top; i++) {
        if (i < s.chase - 1) continue
        const lane = cross.laneAt(s.seed, Math.max(0, i), s.level)
        const y = H - (i - cam.current + 1) * T
        ctx.fillStyle = lane.kind === 'road' ? '#3b3e3c' : lane.kind === 'river' ? '#3d6f93' : i % 2 ? '#5a8a54' : '#66975f'
        ctx.fillRect(0, y, W, T)
        if (lane.kind === 'road') {
          ctx.fillStyle = 'rgba(255,255,255,0.25)'
          for (let x = 0; x < W; x += 40) ctx.fillRect(x + 8, y + T / 2 - 1, 22, 2)
        }
        for (const it of lane.items) {
          const cx = cross.itemX(lane, it, s.t) * T + T / 2
          const w = it.w * T
          ctx.fillStyle = lane.kind === 'river' ? '#8a6a45' : CAR[(i * 7 + Math.floor(it.x0 * 3)) % CAR.length]
          ctx.beginPath()
          ctx.roundRect(cx - w / 2, y + 6, w, T - 12, lane.kind === 'river' ? 8 : 6)
          ctx.fill()
          if (lane.kind === 'road') {
            ctx.fillStyle = 'rgba(255,255,255,0.7)'
            ctx.fillRect(cx + lane.dir * (w / 2 - 8) - 3, y + 10, 6, T - 20)
          }
        }
      }
      // the chase: everything at or below it is swallowed by shade
      const cy = H - (s.chase - cam.current + 1) * T
      if (cy < H) {
        ctx.fillStyle = 'rgba(120,20,20,0.55)'
        ctx.fillRect(0, cy, W, H - cy)
      }
      const py = H - (s.row - cam.current + 1) * T
      const px = s.col * T
      ctx.fillStyle = s.alive ? '#fbf8ee' : pal.danger
      ctx.beginPath()
      ctx.roundRect(px + 7, py + 7, T - 14, T - 14, 8)
      ctx.fill()
      ctx.fillStyle = '#222'
      ctx.fillRect(px + 22, py + 13, 5, 5)
      ctx.fillStyle = pal.warn
      ctx.fillRect(px + 27, py + 19, 6, 4)
    },
  })

  const down = (e: React.PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY }
  }
  const up = (e: React.PointerEvent) => {
    const a = swipe.current
    swipe.current = null
    if (!a) return
    const dx = e.clientX - a.x
    const dy = e.clientY - a.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) queued.current = 'up'
    else queued.current = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'
  }

  return (
    <CanvasStage
      canvasRef={canvas}
      width={W}
      height={H}
      label="Road cross. Hop forward across roads and rivers."
      started={live}
      startText="Press ↑ or tap to start"
      onStart={() => (queued.current = 'up')}
      onPointerDown={down}
      onPointerUp={up}
      className="w-full max-w-[22rem]"
    >
      <Hud
        stats={[
          ['Rows', info.score],
          ['Goal', par],
        ]}
      />
      <p className="min-h-6 text-sm text-fg-muted" aria-live="polite">
        {MESSAGE[info.cause]}
      </p>
      <div className="hidden w-full max-w-xs grid-cols-3 gap-2 [@media(pointer:coarse)]:grid" role="group" aria-label="Touch controls">
        {(
          [
            ['left', '◀'],
            ['up', '▲'],
            ['right', '▶'],
          ] as const
        ).map(([d, l]) => (
          <button
            key={d}
            type="button"
            onClick={() => (queued.current = d)}
            className="h-14 rounded-field bg-surface-sunken text-fg active:bg-surface-hover"
            aria-label={`Hop ${d}`}
          >
            {l}
          </button>
        ))}
      </div>
      <p className="text-sm text-fg-subtle">
        Arrow keys or WASD, or tap to hop and swipe to turn. Stand on logs to cross water. Do not dawdle: the red tide follows.
      </p>
    </CanvasStage>
  )
}
