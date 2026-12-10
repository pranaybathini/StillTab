import { useRef, useState } from 'react'
import { arcade, games } from '@stilltab/core'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { CanvasStage, TouchPad } from './shared/CanvasStage'
import { useRng } from './shared/useRng'
import { useCanvasLoop, useKeys } from './shared/useCanvasLoop'

const { hop } = games

export default function HopGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const par = arcade.gameMeta('hop')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const g = useRef(hop.init(difficulty, rng))
  const keys = useKeys(!paused)
  const pad = useRef(new Set<string>())
  const side = useRef(0)
  const [live, setLive] = useState(false)
  const [score, setScore] = useState(0)
  const ended = useRef(false)

  const update = (dt: number) => {
    const dir =
      side.current ||
      (keys.held('ArrowRight', 'd') || pad.current.has('right') ? 1 : 0) - (keys.held('ArrowLeft', 'a') || pad.current.has('left') ? 1 : 0)
    if (dir && !live) setLive(true)
    if (!live) return
    g.current = hop.step(g.current, dir, dt, rng)
    const s = g.current
    const sc = hop.score(s)
    if (sc !== score) setScore(sc)
    if (!s.alive && !ended.current) {
      ended.current = true
      window.setTimeout(() => onFinish({ outcome: sc >= par ? 'win' : 'loss', score: sc }), 600)
    }
  }

  const canvas = useCanvasLoop({
    width: hop.W,
    height: hop.H,
    paused,
    update,
    draw: (ctx, pal) => {
      const s = g.current
      ctx.clearRect(0, 0, hop.W, hop.H)
      const sy = (h: number) => hop.H - (h - s.cam)
      for (const p of s.platforms) {
        if (p.broken) continue
        ctx.fillStyle = p.kind === 'move' ? pal.warn : p.kind === 'break' ? '#b98a6b' : pal.accent
        ctx.beginPath()
        ctx.roundRect(p.x, sy(p.h), p.w, 10, 5)
        ctx.fill()
        if (p.kind === 'break') {
          ctx.strokeStyle = pal.ground
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(p.x + p.w * 0.5, sy(p.h))
          ctx.lineTo(p.x + p.w * 0.45, sy(p.h) + 10)
          ctx.stroke()
        }
        if (p.spring) {
          ctx.fillStyle = pal.fg
          ctx.fillRect(p.x + p.w / 2 - 6, sy(p.h) - 8, 12, 8)
        }
      }
      const px = s.x
      const py = sy(s.h) - hop.PLAYER_H
      ctx.fillStyle = pal.fg
      ctx.beginPath()
      ctx.roundRect(px, py, hop.PLAYER_W, hop.PLAYER_H, 10)
      ctx.fill()
      ctx.fillStyle = pal.accentFg
      ctx.fillRect(px + (s.facing > 0 ? 17 : 6), py + 9, 5, 5)
      ctx.fillRect(px + (s.facing > 0 ? 9 : 0) + 8, py + 9, 5, 5)
    },
  })

  const press = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    side.current = e.clientX < r.left + r.width / 2 ? -1 : 1
    if (!live) setLive(true)
  }

  return (
    <CanvasStage
      canvasRef={canvas}
      width={hop.W}
      height={hop.H}
      label="Sky hop. Steer left and right as you bounce up."
      started={live}
      startText="Press ← or → to start"
      onStart={() => setLive(true)}
      onPointerDown={press}
      onPointerUp={() => (side.current = 0)}
      onPointerCancel={() => (side.current = 0)}
      className="w-full max-w-[20rem]"
    >
      <Hud
        stats={[
          ['Height', score],
          ['Goal', par],
        ]}
      />
      <TouchPad
        flags={pad}
        buttons={[
          { id: 'left', label: '◀' },
          { id: 'right', label: '▶' },
        ]}
      />
      <p className="text-sm text-fg-subtle">
        Left and right to steer, or hold the left or right side of the screen. You bounce on your own.
      </p>
    </CanvasStage>
  )
}
