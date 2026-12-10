import { useRef, useState } from 'react'
import { arcade, games } from '@stilltab/core'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { CanvasStage, TouchPad } from './shared/CanvasStage'
import { useRng } from './shared/useRng'
import { useCanvasLoop, useKeys } from './shared/useCanvasLoop'

const { invaders } = games

export default function InvadersGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const par = arcade.gameMeta('invaders')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const g = useRef(invaders.init(difficulty))
  const keys = useKeys(!paused)
  const pad = useRef(new Set<string>())
  const [info, setInfo] = useState({ score: 0, lives: g.current.lives, wave: 1 })
  const [live, setLive] = useState(false)
  const ended = useRef(false)
  const clock = useRef(0)

  const update = (dt: number) => {
    clock.current += dt
    const left = keys.held('ArrowLeft', 'a') || pad.current.has('left')
    const right = keys.held('ArrowRight', 'd') || pad.current.has('right')
    const fire = keys.held(' ', 'ArrowUp', 'w') || pad.current.has('fire')
    if ((left || right || fire) && !live) setLive(true)
    if (!live) return
    g.current = invaders.step(g.current, { move: right && !left ? 1 : left && !right ? -1 : 0, fire }, dt, difficulty, rng)
    const s = g.current
    if (s.score !== info.score || s.lives !== info.lives || s.wave !== info.wave) setInfo({ score: s.score, lives: s.lives, wave: s.wave })
    if (!s.alive && !ended.current) {
      ended.current = true
      window.setTimeout(() => onFinish({ outcome: s.score >= par ? 'win' : 'loss', score: s.score, level: s.wave }), 700)
    }
  }

  const canvas = useCanvasLoop({
    width: invaders.W,
    height: invaders.H,
    paused,
    update,
    draw: (ctx, pal) => {
      const s = g.current
      ctx.clearRect(0, 0, invaders.W, invaders.H)
      const wobble = Math.floor(clock.current * 2) % 2
      for (const a of s.aliens) {
        if (!a.alive) continue
        const p = invaders.alienPos(s, a)
        ctx.globalAlpha = 0.5 + 0.5 * (1 - a.row / 6)
        ctx.fillStyle = a.row % 2 ? pal.accent : pal.warn
        ctx.beginPath()
        ctx.roundRect(p.x, p.y, invaders.ALIEN.w, invaders.ALIEN.h, 4)
        ctx.fill()
        ctx.fillStyle = pal.accentFg
        ctx.fillRect(p.x + 4, p.y + 4, 3, 3)
        ctx.fillRect(p.x + invaders.ALIEN.w - 7, p.y + 4, 3, 3)
        ctx.fillStyle = a.row % 2 ? pal.accent : pal.warn
        ctx.fillRect(p.x + (wobble ? 1 : 3), p.y + invaders.ALIEN.h, 3, 3)
        ctx.fillRect(p.x + invaders.ALIEN.w - (wobble ? 4 : 6), p.y + invaders.ALIEN.h, 3, 3)
      }
      ctx.globalAlpha = 1
      ctx.fillStyle = pal.danger
      for (const b of s.bombs) ctx.fillRect(b.x - 1.5, b.y, 3, 8)
      if (s.shot) {
        ctx.fillStyle = pal.fg
        ctx.fillRect(s.shot.x - 1.5, s.shot.y, 3, 9)
      }
      if (s.hurt === 0 || Math.floor(s.hurt * 10) % 2) {
        ctx.fillStyle = pal.fg
        ctx.beginPath()
        ctx.moveTo(s.shipX, invaders.SHIP.y - 6)
        ctx.lineTo(s.shipX + invaders.SHIP.w / 2, invaders.SHIP.y + invaders.SHIP.h)
        ctx.lineTo(s.shipX - invaders.SHIP.w / 2, invaders.SHIP.y + invaders.SHIP.h)
        ctx.closePath()
        ctx.fill()
      }
      ctx.fillStyle = pal.muted
      ctx.font = '600 13px system-ui, sans-serif'
      ctx.textAlign = 'right'
      ctx.fillText(`Wave ${s.wave}`, invaders.W - 8, 18)
    },
  })

  return (
    <CanvasStage
      canvasRef={canvas}
      width={invaders.W}
      height={invaders.H}
      label="Invaders. Move the ship and shoot the descending formation."
      started={live}
      startText="Press any control to begin"
      onStart={() => setLive(true)}
      className="w-full max-w-[24rem]"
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
          { id: 'left', label: '◀' },
          { id: 'fire', label: 'Fire' },
          { id: 'right', label: '▶' },
        ]}
      />
      <p className="text-sm text-fg-subtle">Left and right or A and D to move, Space to fire.</p>
    </CanvasStage>
  )
}
