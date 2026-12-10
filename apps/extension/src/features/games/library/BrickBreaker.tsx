import { useRef, useState } from 'react'
import { arcade, games } from '@stilltab/core'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { CanvasStage } from './shared/CanvasStage'
import { useCanvasLoop, useKeys } from './shared/useCanvasLoop'

const { bricks } = games

export default function BrickBreaker({ difficulty, paused, onFinish }: GameProps) {
  const par = arcade.gameMeta('bricks')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const g = useRef(bricks.init(difficulty))
  const keys = useKeys(!paused)
  const pointer = useRef<number | null>(null)
  const launch = useRef(false)
  const [info, setInfo] = useState({ score: 0, lives: g.current.lives, level: 1 })
  const ended = useRef(false)
  const [live, setLive] = useState(false)

  const worldX = (e: React.PointerEvent<HTMLCanvasElement>) =>
    ((e.clientX - e.currentTarget.getBoundingClientRect().left) / e.currentTarget.clientWidth) * bricks.W

  const update = (dt: number) => {
    let target = pointer.current
    const dir = (keys.held('ArrowRight', 'd') ? 1 : 0) - (keys.held('ArrowLeft', 'a') ? 1 : 0)
    if (dir) {
      target = g.current.paddleX + dir * 340 * dt
      pointer.current = null
    }
    const go = keys.tapped(' ', 'ArrowUp') || launch.current
    launch.current = false
    if (go && !live) setLive(true)
    g.current = bricks.step(g.current, { target, launch: go }, dt)
    const s = g.current
    if (s.score !== info.score || s.lives !== info.lives || s.level !== info.level)
      setInfo({ score: s.score, lives: s.lives, level: s.level })
    if (!s.alive && !ended.current) {
      ended.current = true
      window.setTimeout(() => onFinish({ outcome: s.score >= par ? 'win' : 'loss', score: s.score, level: s.level }), 700)
    }
  }

  const canvas = useCanvasLoop({
    width: bricks.W,
    height: bricks.H,
    paused,
    update,
    draw: (ctx, pal) => {
      const s = g.current
      ctx.clearRect(0, 0, bricks.W, bricks.H)
      s.bricks.forEach((alive, i) => {
        if (!alive) return
        const r = bricks.brickRect(i)
        ctx.globalAlpha = 0.35 + 0.65 * (1 - r.row / Math.max(8, s.rows))
        ctx.fillStyle = r.row % 2 ? pal.accent : pal.warn
        ctx.beginPath()
        ctx.roundRect(r.x, r.y, r.w, r.h, 3)
        ctx.fill()
      })
      ctx.globalAlpha = 1
      ctx.fillStyle = pal.fg
      ctx.beginPath()
      ctx.roundRect(s.paddleX - s.paddleW / 2, bricks.PADDLE_Y, s.paddleW, bricks.PADDLE_H, 5)
      ctx.fill()
      ctx.fillStyle = pal.accent
      ctx.beginPath()
      ctx.arc(s.ball.x, s.ball.y, bricks.BALL_R, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = pal.muted
      for (let i = 0; i < s.lives; i++) ctx.fillRect(8 + i * 12, 14, 8, 8)
      ctx.textAlign = 'right'
      ctx.font = '600 14px system-ui, sans-serif'
      ctx.fillText(`Level ${s.level}`, bricks.W - 8, 22)
    },
  })

  return (
    <CanvasStage
      canvasRef={canvas}
      width={bricks.W}
      height={bricks.H}
      label="Brick breaker. Move the paddle to keep the ball up and clear the wall."
      started={live}
      startText="Press Space or tap to launch"
      onStart={() => (launch.current = true)}
      onPointerDown={(e) => {
        pointer.current = worldX(e)
        launch.current = true
      }}
      onPointerMove={(e) => (pointer.current = worldX(e))}
      className="w-full max-w-[22rem]"
    >
      <Hud
        stats={[
          ['Score', info.score],
          ['Lives', info.lives],
          ['Goal', par],
        ]}
      />
      <p className="text-sm text-fg-subtle">Move the mouse, or use the arrow keys or A and D. Space launches the ball.</p>
    </CanvasStage>
  )
}
