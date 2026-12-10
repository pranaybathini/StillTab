import { useRef, useState } from 'react'
import { arcade, games } from '@stilltab/core'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { CanvasStage } from './shared/CanvasStage'
import { useRng } from './shared/useRng'
import { useCanvasLoop, useKeys } from './shared/useCanvasLoop'

const { flap } = games

export default function FlapGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const par = arcade.gameMeta('flap')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const g = useRef(flap.init())
  const keys = useKeys(!paused)
  const tap = useRef(false)
  const [score, setScore] = useState(0)
  const [live, setLive] = useState(false)
  const ended = useRef(false)
  const t = useRef(0)

  const update = (dt: number) => {
    t.current += dt
    const hit = keys.tapped(' ', 'ArrowUp', 'w') || tap.current
    tap.current = false
    if (hit && !live) setLive(true)
    g.current = flap.step(g.current, hit, dt, difficulty, rng)
    if (g.current.score !== score) setScore(g.current.score)
    if (!g.current.alive && !ended.current) {
      ended.current = true
      window.setTimeout(
        () =>
          onFinish({
            outcome: g.current.score >= par ? 'win' : 'loss',
            score: g.current.score,
            level: Math.floor(g.current.score / 5) + 1,
          }),
        700,
      )
    }
  }

  const canvas = useCanvasLoop({
    width: flap.W,
    height: flap.H,
    paused,
    update,
    draw: (ctx, pal) => {
      const s = g.current
      ctx.clearRect(0, 0, flap.W, flap.H)
      const gap = flap.CONFIG[difficulty].gap
      ctx.fillStyle = pal.fg
      ctx.globalAlpha = 0.55
      for (const p of s.pipes) {
        ctx.beginPath()
        ctx.roundRect(p.x, -10, flap.PIPE_W, p.gapY - gap / 2 + 10, 6)
        ctx.roundRect(p.x, p.gapY + gap / 2, flap.PIPE_W, flap.GROUND - p.gapY - gap / 2 + 10, 6)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      ctx.fillStyle = pal.ground
      ctx.fillRect(0, flap.GROUND, flap.W, flap.H - flap.GROUND)
      ctx.strokeStyle = pal.muted
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(0, flap.GROUND)
      ctx.lineTo(flap.W, flap.GROUND)
      ctx.stroke()
      const bob = s.started ? 0 : Math.sin(t.current * 4) * 6
      const tilt = Math.max(-0.5, Math.min(1, s.vy / 500))
      ctx.save()
      ctx.translate(flap.BIRD.x, s.y + bob)
      ctx.rotate(tilt)
      ctx.fillStyle = s.alive ? pal.accent : pal.danger
      ctx.beginPath()
      ctx.arc(0, 0, flap.BIRD.r, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = pal.accentFg
      ctx.fillRect(4, -5, 4, 4)
      ctx.fillStyle = pal.warn
      ctx.beginPath()
      ctx.moveTo(flap.BIRD.r - 2, 0)
      ctx.lineTo(flap.BIRD.r + 7, 3)
      ctx.lineTo(flap.BIRD.r - 2, 6)
      ctx.fill()
      ctx.restore()
      ctx.fillStyle = pal.fg
      ctx.font = '600 34px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(String(s.score), flap.W / 2, 60)
    },
  })

  return (
    <CanvasStage
      canvasRef={canvas}
      width={flap.W}
      height={flap.H}
      label="Flap. Tap to flap through the gaps."
      started={live}
      startText="Press Space or tap to flap"
      onStart={() => (tap.current = true)}
      onPointerDown={() => (tap.current = true)}
      className="w-full max-w-[20rem]"
    >
      <Hud
        stats={[
          ['Pipes', score],
          ['Goal', par],
        ]}
      />
      <p className="text-sm text-fg-subtle">Space, Up or tap to flap. Thread the gaps.</p>
    </CanvasStage>
  )
}
