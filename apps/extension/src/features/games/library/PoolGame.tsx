import { useRef, useState } from 'react'
import { games } from '@stilltab/core'
import type { GameProps } from '../platform/types'
import { sfx } from '../platform/sound'
import { Hud } from './shared/Hud'
import { CanvasStage } from './shared/CanvasStage'
import { AimControls } from './shared/AimControls'
import { useAim, worldPoint } from './shared/useAim'
import { useCanvasLoop } from './shared/useCanvasLoop'
import { useRng } from './shared/useRng'

const { pool } = games
const COLORS = ['#f4f1e6', '#e6cf6b', '#6f8fe0', '#e0685a', '#8e6fd0', '#e8a65a', '#4fa36a', '#9a3d3d', '#2a2a2a', '#e6cf6b']

export default function PoolGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const g = useRef(pool.init(difficulty, rng))
  const ended = useRef(false)
  const [info, setInfo] = useState<{ shots: number; left: number; msg: string; next: number }>({
    shots: 0,
    left: pool.CONFIG[difficulty].balls,
    msg: '',
    next: 1,
  })
  const cfg = pool.CONFIG[difficulty]

  const { aim, tick, handlers } = useAim({
    enabled: true,
    paused,
    startAngle: 0,
    maxPull: 90,
    fromWorld: (e) => worldPoint(e, pool.W, pool.H),
    onShoot: (a, p) => {
      if (!g.current.moving && !ended.current) {
        g.current = pool.shoot(g.current, a, p)
        sfx('hit')
      }
    },
  })
  const shoot = (a: number, p: number) => {
    if (!g.current.moving && !ended.current) {
      g.current = pool.shoot(g.current, a, p)
      sfx('hit')
    }
  }

  const update = (dt: number) => {
    tick(dt)
    const was = g.current
    g.current = pool.step(g.current, dt, difficulty)
    const s = g.current
    const total = pool.total(s)
    if (total !== info.shots || pool.remaining(s) !== info.left || s.message !== info.msg || s.next !== info.next)
      setInfo({ shots: total, left: pool.remaining(s), msg: s.message, next: s.next })
    if (was.moving && !s.moving && !ended.current && (pool.won(s) || pool.lost(s, difficulty))) {
      ended.current = true
      const win = pool.won(s)
      window.setTimeout(() => onFinish({ outcome: win ? 'win' : 'loss', score: total }), 800)
    }
  }

  const canvas = useCanvasLoop({
    width: pool.W,
    height: pool.H,
    paused,
    update,
    draw: (ctx, pal) => {
      const s = g.current
      ctx.clearRect(0, 0, pool.W, pool.H)
      ctx.fillStyle = '#5a3a26'
      ctx.beginPath()
      ctx.roundRect(0, 0, pool.W, pool.H, 16)
      ctx.fill()
      ctx.fillStyle = '#2f6b4f'
      ctx.fillRect(pool.RAIL - 6, pool.RAIL - 6, pool.W - 2 * pool.RAIL + 12, pool.H - 2 * pool.RAIL + 12)
      ctx.fillStyle = '#0d0f0d'
      for (const p of pool.pockets()) {
        ctx.beginPath()
        ctx.arc(p.x, p.y, cfg.pocket, 0, Math.PI * 2)
        ctx.fill()
      }
      for (const b of s.balls) {
        if (b.potted) continue
        ctx.fillStyle = b.id === 0 ? COLORS[0] : COLORS[b.id % COLORS.length]
        ctx.beginPath()
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
        ctx.fill()
        if (b.id > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.85)'
          ctx.beginPath()
          ctx.arc(b.x, b.y, b.r * 0.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#111'
          ctx.font = '700 8px system-ui, sans-serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(String(b.id), b.x, b.y + 0.5)
        }
      }
      if (!s.moving && !ended.current) {
        const c = pool.cue(s)
        const a = aim.current
        const len = 30 + a.power * 150
        ctx.strokeStyle = pal.fg
        ctx.globalAlpha = 0.75
        ctx.setLineDash([5, 6])
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(c.x, c.y)
        ctx.lineTo(c.x + Math.cos(a.angle) * len, c.y + Math.sin(a.angle) * len)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.globalAlpha = 1
        // the cue stick, behind the ball
        ctx.strokeStyle = '#d9b27c'
        ctx.lineWidth = 4
        const back = 14 + a.power * 40
        ctx.beginPath()
        ctx.moveTo(c.x - Math.cos(a.angle) * back, c.y - Math.sin(a.angle) * back)
        ctx.lineTo(c.x - Math.cos(a.angle) * (back + 90), c.y - Math.sin(a.angle) * (back + 90))
        ctx.stroke()
      }
    },
  })

  return (
    <CanvasStage
      canvasRef={canvas}
      width={pool.W}
      height={pool.H}
      label="Pool table. Drag away from where you want the cue ball to go, then release."
      started
      startText=""
      onStart={() => undefined}
      className="w-full max-w-[36rem]"
      {...handlers}
    >
      <Hud
        stats={[
          ['Shots', info.shots],
          ['Left', info.left],
          ['Limit', cfg.cap],
        ]}
      />
      <p className="min-h-6 text-sm text-fg-muted" aria-live="polite">
        {info.msg || (cfg.ordered ? `Pot the balls in order. Next: ${info.next}` : 'Pot every ball.')}
      </p>
      <AimControls aim={aim} onShoot={shoot} ready={() => !g.current.moving && !ended.current} />
      <p className="text-sm text-fg-subtle">
        Use the joystick and power slider, then Shoot. You can also drag on the table, or use arrows and Space.
      </p>
    </CanvasStage>
  )
}
