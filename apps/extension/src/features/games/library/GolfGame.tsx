import { useEffect, useRef, useState } from 'react'
import { games } from '@stilltab/core'
import type { GameProps } from '../platform/types'
import { sfx } from '../platform/sound'
import { Hud } from './shared/Hud'
import { CanvasStage } from './shared/CanvasStage'
import { AimControls } from './shared/AimControls'
import { useAim, worldPoint } from './shared/useAim'
import { useCanvasLoop } from './shared/useCanvasLoop'

const { golf } = games

export default function GolfGame({ difficulty, paused, onFinish }: GameProps) {
  const g = useRef(golf.init(difficulty))
  const ended = useRef(false)
  const timer = useRef(0)
  const [info, setInfo] = useState({ hole: 0, strokes: 0, total: 0, sunk: false })
  const holes = golf.holeCount(difficulty)
  const cfg = golf.CONFIG[difficulty]

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const { aim, tick, handlers } = useAim({
    enabled: true,
    paused,
    startAngle: 0,
    maxPull: 80,
    fromWorld: (e) => worldPoint(e, golf.W, golf.H),
    onShoot: (a, p) => {
      g.current = golf.shoot(g.current, a, p)
      sfx('hit')
    },
  })

  const shoot = (a: number, p: number) => {
    g.current = golf.shoot(g.current, a, p)
    sfx('hit')
  }

  const update = (dt: number) => {
    tick(dt)
    const was = g.current
    g.current = golf.step(g.current, dt)
    let s = g.current
    if (s.sunk && !was.sunk && !ended.current) {
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        g.current = golf.nextHole(g.current)
        const n = g.current
        if (n.done && !ended.current) {
          ended.current = true
          const total = golf.total(n)
          onFinish({ outcome: total <= golf.parTotal(difficulty) + 2 ? 'win' : 'loss', score: total })
        } else aim.current.angle = Math.atan2(golf.HOLES[n.hole].cup.y - n.ball.y, golf.HOLES[n.hole].cup.x - n.ball.x)
      }, 1000)
    }
    s = g.current
    const strokes = s.strokes[s.hole] ?? 0
    const total = golf.total(s)
    if (s.hole !== info.hole || strokes !== info.strokes || total !== info.total || s.sunk !== info.sunk)
      setInfo({ hole: s.hole, strokes, total, sunk: s.sunk })
  }

  const canvas = useCanvasLoop({
    width: golf.W,
    height: golf.H,
    paused,
    update,
    draw: (ctx, pal) => {
      const s = g.current
      const hole = golf.HOLES[Math.min(s.hole, golf.HOLES.length - 1)]
      ctx.clearRect(0, 0, golf.W, golf.H)
      ctx.fillStyle = '#6aa564'
      ctx.beginPath()
      ctx.roundRect(0, 0, golf.W, golf.H, 14)
      ctx.fill()
      ctx.fillStyle = '#4b7f49'
      ctx.fillRect(golf.WALL, golf.WALL, golf.W - 2 * golf.WALL, golf.H - 2 * golf.WALL)
      ctx.fillStyle = '#d8c58a'
      for (const r of hole.sand) ctx.fillRect(r.x, r.y, r.w, r.h)
      ctx.fillStyle = '#6b5a45'
      for (const w of hole.walls) {
        ctx.beginPath()
        ctx.roundRect(w.x, w.y, w.w, w.h, 3)
        ctx.fill()
      }
      if (cfg.movers) {
        ctx.fillStyle = pal.warn
        for (const m of hole.movers) {
          const r = golf.moverRect(m, s.clock)
          ctx.beginPath()
          ctx.roundRect(r.x, r.y, r.w, r.h, 3)
          ctx.fill()
        }
      }
      ctx.fillStyle = '#101310'
      ctx.beginPath()
      ctx.arc(hole.cup.x, hole.cup.y, cfg.cup, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#f2f1ec'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(hole.cup.x, hole.cup.y)
      ctx.lineTo(hole.cup.x, hole.cup.y - 30)
      ctx.stroke()
      ctx.fillStyle = pal.danger
      ctx.fillRect(hole.cup.x, hole.cup.y - 30, 12, 8)
      if (!s.sunk) {
        ctx.fillStyle = '#fbf8ee'
        ctx.beginPath()
        ctx.arc(s.ball.x, s.ball.y, s.ball.r, 0, Math.PI * 2)
        ctx.fill()
        if (!s.moving && !s.done) {
          const a = aim.current
          const len = 20 + a.power * 130
          ctx.strokeStyle = '#fbf8ee'
          ctx.globalAlpha = 0.8
          ctx.setLineDash([4, 5])
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(s.ball.x, s.ball.y)
          ctx.lineTo(s.ball.x + Math.cos(a.angle) * len, s.ball.y + Math.sin(a.angle) * len)
          ctx.stroke()
          ctx.setLineDash([])
          ctx.globalAlpha = 1
        }
      }
    },
  })

  const par = golf.HOLES[info.hole]?.par ?? 0
  return (
    <CanvasStage
      canvasRef={canvas}
      width={golf.W}
      height={golf.H}
      label="Mini golf course. Drag away from the hole to line up a putt, then release."
      started
      startText=""
      onStart={() => undefined}
      className="w-full max-w-[36rem]"
      {...handlers}
    >
      <Hud
        stats={[
          ['Hole', `${info.hole + 1}/${holes}`],
          ['Par', par],
          ['Strokes', info.strokes],
          ['Total', info.total],
        ]}
      />
      <p className="min-h-6 text-sm text-fg-muted" aria-live="polite">
        {info.sunk
          ? info.strokes === 1
            ? 'Hole in one!'
            : `Sunk in ${info.strokes}.`
          : `Seven strokes and the ball is picked up.${cfg.movers ? ' Watch the orange blockers.' : ''}`}
      </p>
      <AimControls aim={aim} onShoot={shoot} ready={() => !g.current.moving && !g.current.sunk && !g.current.done} />
      <p className="text-sm text-fg-subtle">
        Use the joystick and power slider, then Shoot. You can also drag on the course, or use arrows and Space.
      </p>
    </CanvasStage>
  )
}
