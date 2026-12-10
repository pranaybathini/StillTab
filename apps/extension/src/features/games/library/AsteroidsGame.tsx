import { useRef, useState } from 'react'
import { arcade, games } from '@stilltab/core'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { CanvasStage, TouchPad } from './shared/CanvasStage'
import { useRng } from './shared/useRng'
import { useCanvasLoop, useKeys } from './shared/useCanvasLoop'

const { asteroids } = games

/** A rock's outline: a ring of points, bumpy in a way that depends only on its size and index, so it never shimmers. */
const outline = (size: number) => Array.from({ length: 10 }, (_, i) => 0.78 + 0.22 * Math.abs(Math.sin(i * 12.9898 + size * 4.1)))

export default function AsteroidsGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const par = arcade.gameMeta('asteroids')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const g = useRef(asteroids.init(difficulty, rng))
  const keys = useKeys(!paused)
  const pad = useRef(new Set<string>())
  const [info, setInfo] = useState({ score: 0, lives: g.current.lives, wave: 1 })
  const [live, setLive] = useState(false)
  const ended = useRef(false)
  const thrusting = useRef(false)

  const update = (dt: number) => {
    const left = keys.held('ArrowLeft', 'a') || pad.current.has('left')
    const right = keys.held('ArrowRight', 'd') || pad.current.has('right')
    const thrust = keys.held('ArrowUp', 'w') || pad.current.has('thrust')
    const fire = keys.held(' ') || pad.current.has('fire')
    if ((left || right || thrust || fire) && !live) setLive(true)
    if (!live) return
    thrusting.current = thrust
    g.current = asteroids.step(g.current, { rot: right && !left ? 1 : left && !right ? -1 : 0, thrust, fire }, dt, difficulty, rng)
    const s = g.current
    if (s.score !== info.score || s.lives !== info.lives || s.wave !== info.wave) setInfo({ score: s.score, lives: s.lives, wave: s.wave })
    if (!s.alive && !ended.current) {
      ended.current = true
      window.setTimeout(() => onFinish({ outcome: s.score >= par ? 'win' : 'loss', score: s.score, level: s.wave }), 700)
    }
  }

  const canvas = useCanvasLoop({
    width: asteroids.W,
    height: asteroids.H,
    paused,
    update,
    draw: (ctx, pal) => {
      const s = g.current
      ctx.clearRect(0, 0, asteroids.W, asteroids.H)
      ctx.lineWidth = 2
      ctx.strokeStyle = pal.fg
      ctx.globalAlpha = 0.8
      for (const r of s.rocks) {
        const rad = asteroids.RADIUS[r.size]
        ctx.beginPath()
        outline(r.size).forEach((k, i, all) => {
          const a = (i / all.length) * Math.PI * 2
          const x = r.x + Math.cos(a) * rad * k
          const y = r.y + Math.sin(a) * rad * k
          if (i) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
        })
        ctx.closePath()
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.fillStyle = pal.warn
      for (const b of s.bullets) ctx.fillRect(b.x - 1.5, b.y - 1.5, 3, 3)
      if (s.safe === 0 || Math.floor(s.safe * 8) % 2) {
        ctx.save()
        ctx.translate(s.ship.x, s.ship.y)
        ctx.rotate(s.ship.a)
        ctx.strokeStyle = pal.accent
        ctx.beginPath()
        ctx.moveTo(11, 0)
        ctx.lineTo(-8, 7)
        ctx.lineTo(-4, 0)
        ctx.lineTo(-8, -7)
        ctx.closePath()
        ctx.stroke()
        if (thrusting.current) {
          ctx.strokeStyle = pal.warn
          ctx.beginPath()
          ctx.moveTo(-5, 3)
          ctx.lineTo(-13 - Math.random() * 4, 0)
          ctx.lineTo(-5, -3)
          ctx.stroke()
        }
        ctx.restore()
      }
    },
  })

  return (
    <CanvasStage
      canvasRef={canvas}
      width={asteroids.W}
      height={asteroids.H}
      label="Asteroids. Rotate, thrust and shoot the rocks."
      started={live}
      startText="Press any control to begin"
      onStart={() => setLive(true)}
    >
      <Hud
        stats={[
          ['Score', info.score],
          ['Lives', info.lives],
          ['Goal', par],
        ]}
      />
      <TouchPad
        flags={pad}
        buttons={[
          { id: 'left', label: '⟲' },
          { id: 'thrust', label: 'Thrust' },
          { id: 'fire', label: 'Fire' },
          { id: 'right', label: '⟳' },
        ]}
      />
      <p className="text-sm text-fg-subtle">Left and right to turn, Up to thrust, Space to fire. The field wraps around.</p>
    </CanvasStage>
  )
}
