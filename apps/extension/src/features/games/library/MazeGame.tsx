import { useRef, useState } from 'react'
import { arcade, games } from '@stilltab/core'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { CanvasStage, TouchPad } from './shared/CanvasStage'
import { useRng } from './shared/useRng'
import { useCanvasLoop, useKeys } from './shared/useCanvasLoop'

const { maze } = games
const T = 20
const W = maze.W * T
const H = maze.H * T
const GHOST_COLORS = ['#e0685a', '#e8a65a', '#6fc1d6', '#d98fa8']

export default function MazeGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const par = arcade.gameMeta('maze')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const g = useRef(maze.init(difficulty, rng))
  const keys = useKeys(!paused)
  const pad = useRef(new Set<string>())
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const dirNow = useRef<{ dx: number; dy: number } | null>(null)
  const [live, setLive] = useState(false)
  const [info, setInfo] = useState({ score: 0, lives: g.current.lives, level: 1 })
  const ended = useRef(false)

  const update = (dt: number) => {
    const d = keys.held('ArrowLeft', 'a')
      ? { dx: -1, dy: 0 }
      : keys.held('ArrowRight', 'd')
        ? { dx: 1, dy: 0 }
        : keys.held('ArrowUp', 'w')
          ? { dx: 0, dy: -1 }
          : keys.held('ArrowDown', 's')
            ? { dx: 0, dy: 1 }
            : pad.current.has('left')
              ? { dx: -1, dy: 0 }
              : pad.current.has('right')
                ? { dx: 1, dy: 0 }
                : pad.current.has('up')
                  ? { dx: 0, dy: -1 }
                  : pad.current.has('down')
                    ? { dx: 0, dy: 1 }
                    : dirNow.current
    if (d && !live) setLive(true)
    if (!live) return
    g.current = maze.step(g.current, d, dt, difficulty, rng)
    dirNow.current = null
    const s = g.current
    if (s.score !== info.score || s.lives !== info.lives || s.level !== info.level)
      setInfo({ score: s.score, lives: s.lives, level: s.level })
    if (!s.alive && !ended.current) {
      ended.current = true
      window.setTimeout(() => onFinish({ outcome: s.score >= par ? 'win' : 'loss', score: s.score, level: s.level }), 700)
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
      ctx.fillStyle = pal.accent
      ctx.globalAlpha = 0.28
      for (let y = 0; y < maze.H; y++)
        for (let x = 0; x < maze.W; x++)
          if (s.grid[y][x] === '#') {
            ctx.beginPath()
            ctx.roundRect(x * T + 1, y * T + 1, T - 2, T - 2, 4)
            ctx.fill()
          }
      ctx.globalAlpha = 1
      const pulse = 0.6 + 0.4 * Math.sin(s.clock * 8)
      for (let y = 0; y < maze.H; y++)
        for (let x = 0; x < maze.W; x++) {
          const c = s.grid[y][x]
          if (c === '.') {
            ctx.fillStyle = pal.fg
            ctx.globalAlpha = 0.7
            ctx.fillRect(x * T + T / 2 - 1.5, y * T + T / 2 - 1.5, 3, 3)
            ctx.globalAlpha = 1
          } else if (c === 'o') {
            ctx.fillStyle = pal.warn
            ctx.beginPath()
            ctx.arc(x * T + T / 2, y * T + T / 2, 4 + pulse * 2, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      const p = maze.pos(s.player)
      const px = (((p.x % maze.W) + maze.W) % maze.W) * T + T / 2
      const py = p.y * T + T / 2
      const face = Math.atan2(s.player.dy || 0, s.player.dx || 1)
      const mouth = 0.15 + 0.3 * Math.abs(Math.sin(s.clock * 14))
      if (s.hurt === 0 || Math.floor(s.hurt * 10) % 2) {
        ctx.fillStyle = pal.accent
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.arc(px, py, T / 2 - 2, face + mouth, face + Math.PI * 2 - mouth)
        ctx.closePath()
        ctx.fill()
      }
      s.ghosts.forEach((gh) => {
        const q = maze.pos(gh)
        const gx = (((q.x % maze.W) + maze.W) % maze.W) * T + T / 2
        const gy = q.y * T + T / 2
        const scared = s.power > 0 && !gh.eaten
        const blink = scared && s.power < 2 && Math.floor(s.power * 6) % 2
        if (!gh.eaten) {
          ctx.fillStyle = scared ? (blink ? pal.fg : '#4c6bd0') : GHOST_COLORS[gh.kind % 4]
          ctx.beginPath()
          ctx.arc(gx, gy - 1, T / 2 - 2, Math.PI, 0)
          ctx.lineTo(gx + T / 2 - 2, gy + T / 2 - 2)
          for (let i = 0; i < 3; i++)
            ctx.lineTo(gx + T / 2 - 2 - ((i + 1) * (T - 4)) / 3 + (i % 2 ? 0 : 0), gy + T / 2 - 2 - (i % 2 ? 0 : 3))
          ctx.lineTo(gx - T / 2 + 2, gy + T / 2 - 2)
          ctx.closePath()
          ctx.fill()
        }
        ctx.fillStyle = '#fff'
        ctx.fillRect(gx - 5, gy - 4, 3, 4)
        ctx.fillRect(gx + 2, gy - 4, 3, 4)
      })
    },
  })

  const down = (e: React.PointerEvent) => (swipe.current = { x: e.clientX, y: e.clientY })
  const up = (e: React.PointerEvent) => {
    const a = swipe.current
    swipe.current = null
    if (!a) return setLive(true)
    const dx = e.clientX - a.x
    const dy = e.clientY - a.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return setLive(true)
    dirNow.current = Math.abs(dx) > Math.abs(dy) ? { dx: Math.sign(dx), dy: 0 } : { dx: 0, dy: Math.sign(dy) }
  }

  return (
    <CanvasStage
      canvasRef={canvas}
      width={W}
      height={H}
      label="Maze chase. Eat the dots and avoid the ghosts."
      started={live}
      startText="Press an arrow key or swipe to start"
      onStart={() => setLive(true)}
      onPointerDown={down}
      onPointerUp={up}
      className="w-full max-w-[22rem]"
    >
      <Hud
        stats={[
          ['Score', info.score],
          ['Lives', info.lives],
          ['Maze', info.level],
          ['Goal', par],
        ]}
      />
      <TouchPad
        flags={pad}
        buttons={[
          { id: 'left', label: '◀' },
          { id: 'up', label: '▲' },
          { id: 'down', label: '▼' },
          { id: 'right', label: '▶' },
        ]}
      />
      <p className="text-sm text-fg-subtle">Arrow keys or WASD, or swipe. Orange pellets let you eat the ghosts for a few seconds.</p>
    </CanvasStage>
  )
}
