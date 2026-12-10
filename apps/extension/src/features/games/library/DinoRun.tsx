import { useRef, useState } from 'react'
import { arcade, games } from '@stilltab/core'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { CanvasStage } from './shared/CanvasStage'
import { useRng } from './shared/useRng'
import { useCanvasLoop, useKeys } from './shared/useCanvasLoop'

const { dino } = games
const GROUND = 160

export default function DinoRun({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const par = arcade.gameMeta('dino')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const g = useRef(dino.init(difficulty))
  const keys = useKeys(!paused)
  const tap = useRef(false)
  const started = useRef(false)
  const [live, setLive] = useState(false)
  const [score, setScore] = useState(0)
  const ended = useRef(false)
  const clock = useRef(0)

  const start = () => {
    started.current = true
    setLive(true)
  }

  const update = (dt: number) => {
    const jump = keys.tapped(' ', 'ArrowUp', 'w') || tap.current
    tap.current = false
    if (!started.current) {
      if (jump) start()
      return
    }
    clock.current += dt
    g.current = dino.step(g.current, { jump, duck: keys.held('ArrowDown', 's') }, dt, difficulty, rng)
    if (g.current.score !== score) setScore(g.current.score)
    if (!g.current.alive && !ended.current) {
      ended.current = true
      window.setTimeout(
        () =>
          onFinish({
            outcome: g.current.score >= par ? 'win' : 'loss',
            score: g.current.score,
            level: Math.floor(g.current.score / 100) + 1,
          }),
        700,
      )
    }
  }

  const canvas = useCanvasLoop({
    width: dino.W,
    height: dino.H,
    paused,
    update,
    draw: (ctx, pal) => {
      const s = g.current
      ctx.clearRect(0, 0, dino.W, dino.H)
      ctx.strokeStyle = pal.muted
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(0, GROUND + 1)
      ctx.lineTo(dino.W, GROUND + 1)
      ctx.stroke()
      // Ground ticks slide past at the run's speed.
      ctx.fillStyle = pal.muted
      for (let i = 0; i < 14; i++)
        ctx.fillRect(((((i * 53 - s.dist) % (dino.W + 40)) + dino.W + 40) % (dino.W + 40)) - 20, GROUND + 8 + (i % 3) * 7, 8, 2)
      for (const o of s.obstacles) {
        const top = GROUND - o.y - o.h
        if (o.kind === 'cactus') {
          ctx.fillStyle = pal.fg
          ctx.globalAlpha = 0.75
          ctx.fillRect(o.x + o.w * 0.35, top, o.w * 0.3, o.h)
          ctx.fillRect(o.x, top + o.h * 0.3, o.w * 0.35, o.h * 0.14)
          ctx.fillRect(o.x + o.w * 0.65, top + o.h * 0.45, o.w * 0.35, o.h * 0.14)
          ctx.globalAlpha = 1
        } else {
          ctx.fillStyle = pal.danger
          const flap = Math.sin(clock.current * 18) > 0
          ctx.beginPath()
          ctx.ellipse(o.x + o.w / 2, top + o.h / 2, o.w / 2, o.h / 3, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillRect(o.x + o.w * 0.3, flap ? top - 2 : top + o.h * 0.55, o.w * 0.35, 5)
        }
      }
      const duck = s.duck && s.y === 0
      const h = duck ? dino.PLAYER.duck : dino.PLAYER.stand
      const w = duck ? dino.PLAYER.w + 8 : dino.PLAYER.w
      const top = GROUND - s.y - h
      ctx.fillStyle = s.alive ? pal.accent : pal.danger
      ctx.beginPath()
      ctx.roundRect(dino.PLAYER.x, top, w, h, 5)
      ctx.fill()
      ctx.fillStyle = pal.accentFg
      ctx.fillRect(dino.PLAYER.x + w - 9, top + 5, 3, 3)
      const leg = s.y === 0 && Math.floor(clock.current * 12) % 2 === 0
      ctx.fillStyle = pal.accent
      ctx.fillRect(dino.PLAYER.x + 4, top + h, 5, leg ? 4 : 2)
      ctx.fillRect(dino.PLAYER.x + w - 10, top + h, 5, leg ? 2 : 4)
    },
  })

  return (
    <CanvasStage
      canvasRef={canvas}
      width={dino.W}
      height={dino.H}
      label="Dino run. Jump the cacti and duck the birds."
      started={live}
      startText="Press Space or tap to run"
      onStart={start}
      onPointerDown={() => (tap.current = true)}
    >
      <Hud
        stats={[
          ['Score', score],
          ['Goal', par],
        ]}
      />
      <p className="text-sm text-fg-subtle">Space, W or Up to jump, Down or S to duck. Tap the screen to jump.</p>
    </CanvasStage>
  )
}
