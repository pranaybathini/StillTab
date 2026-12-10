import { useRef, useState } from 'react'
import { arcade, games } from '@stilltab/core'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { CanvasStage, TouchPad } from './shared/CanvasStage'
import { useRng } from './shared/useRng'
import { useCanvasLoop, useKeys } from './shared/useCanvasLoop'

const { blocks } = games
const CELL = 24
const BOARD_W = blocks.COLS * CELL
const W = BOARD_W + 96
const H = blocks.ROWS * CELL
const COLORS = ['', '#6fc1d6', '#e6cf6b', '#d98fa8', '#8fc98a', '#e0685a', '#6f8fe0', '#e8a65a']

const cells = (m: number[][]) => m.flatMap((row, r) => row.flatMap((v, c) => (v ? [[r, c]] : [])))

export default function BlocksGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const par = arcade.gameMeta('blocks')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const g = useRef(blocks.init(difficulty, rng))
  const keys = useKeys(!paused)
  const pad = useRef(new Set<string>())
  const [info, setInfo] = useState({ score: 0, lines: 0, level: g.current.level })
  const ended = useRef(false)
  // Held-key repeat: one step on press, then a pause, then a steady repeat.
  const repeat = useRef({ dir: 0, wait: 0, soft: 0 })
  const padTap = useRef(new Set<string>())

  const update = (dt: number) => {
    let s = g.current
    if (!s.alive) return
    const left = keys.held('ArrowLeft', 'a') || pad.current.has('left')
    const right = keys.held('ArrowRight', 'd') || pad.current.has('right')
    const dir = right && !left ? 1 : left && !right ? -1 : 0
    const r = repeat.current
    if (dir !== r.dir) {
      r.dir = dir
      r.wait = 0.17
      if (dir) s = blocks.move(s, dir)
    } else if (dir) {
      r.wait -= dt
      if (r.wait <= 0) {
        r.wait += 0.055
        s = blocks.move(s, dir)
      }
    }
    if (keys.tapped('ArrowUp', 'x', 'w') || padTap.current.delete('rotate')) s = blocks.rotate(s, 1)
    if (keys.tapped('z')) s = blocks.rotate(s, -1)
    if (keys.tapped(' ') || padTap.current.delete('drop')) s = blocks.hardDrop(s, rng)
    if (keys.held('ArrowDown', 's') || pad.current.has('down')) {
      r.soft -= dt
      if (r.soft <= 0) {
        r.soft = 0.045
        s = blocks.softDrop(s, rng)
      }
    } else r.soft = 0
    s = blocks.tick(s, dt, rng)
    g.current = s
    if (s.score !== info.score || s.lines !== info.lines || s.level !== info.level)
      setInfo({ score: s.score, lines: s.lines, level: s.level })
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
      ctx.fillStyle = 'rgba(255,255,255,0.03)'
      for (let r = 0; r < blocks.ROWS; r++)
        for (let c = 0; c < blocks.COLS; c++) if ((r + c) % 2) ctx.fillRect(c * CELL, r * CELL, CELL, CELL)
      const block = (c: number, r: number, color: string, alpha = 1) => {
        ctx.globalAlpha = alpha
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.roundRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2, 4)
        ctx.fill()
        ctx.globalAlpha = 1
      }
      s.board.forEach((v, i) => v && block(i % blocks.COLS, Math.floor(i / blocks.COLS), COLORS[v]))
      if (s.alive) {
        const gy = blocks.ghostY(s)
        for (const [r, c] of cells(s.piece.m)) block(s.piece.x + c, gy + r, COLORS[s.piece.t], 0.22)
        for (const [r, c] of cells(s.piece.m)) block(s.piece.x + c, s.piece.y + r, COLORS[s.piece.t])
      }
      ctx.strokeStyle = pal.muted
      ctx.globalAlpha = 0.5
      ctx.strokeRect(0.5, 0.5, BOARD_W - 1, H - 1)
      ctx.globalAlpha = 1
      ctx.fillStyle = pal.muted
      ctx.font = '600 11px system-ui, sans-serif'
      ctx.fillText('NEXT', BOARD_W + 14, 20)
      s.queue.slice(0, 3).forEach((t, i) => {
        const shape = SHAPE_CELLS[t]
        for (const [r, c] of shape) {
          ctx.fillStyle = COLORS[t]
          ctx.beginPath()
          ctx.roundRect(BOARD_W + 14 + c * 14, 32 + i * 64 + r * 14, 12, 12, 3)
          ctx.fill()
        }
      })
    },
  })

  return (
    <CanvasStage
      canvasRef={canvas}
      width={W}
      height={H}
      label="Blocks. Stack the falling pieces to clear lines."
      started
      startText=""
      onStart={() => undefined}
      className="w-full max-w-[18rem]"
    >
      <Hud
        stats={[
          ['Score', info.score],
          ['Lines', info.lines],
          ['Speed', info.level],
          ['Goal', par],
        ]}
      />
      <TouchPad
        flags={pad}
        buttons={[
          { id: 'left', label: '◀' },
          { id: 'down', label: '▼' },
          { id: 'right', label: '▶' },
        ]}
      />
      <div className="hidden w-full max-w-md grid-cols-2 gap-2 [@media(pointer:coarse)]:grid">
        <button
          type="button"
          onClick={() => padTap.current.add('rotate')}
          className="h-12 rounded-field bg-surface-sunken text-sm font-medium text-fg active:bg-surface-hover"
        >
          Turn
        </button>
        <button
          type="button"
          onClick={() => padTap.current.add('drop')}
          className="h-12 rounded-field bg-surface-sunken text-sm font-medium text-fg active:bg-surface-hover"
        >
          Drop
        </button>
      </div>
      <p className="text-sm text-fg-subtle">Left and right to move, Up or X to turn, Z to turn back, Down to speed up, Space to drop.</p>
    </CanvasStage>
  )
}

/** Preview shapes (row, column of each filled square) for the next-piece panel. */
const SHAPE_CELLS: Record<number, number[][]> = {
  1: [
    [0, 0],
    [0, 1],
    [0, 2],
    [0, 3],
  ],
  2: [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ],
  3: [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, 2],
  ],
  4: [
    [0, 1],
    [0, 2],
    [1, 0],
    [1, 1],
  ],
  5: [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 2],
  ],
  6: [
    [0, 0],
    [1, 0],
    [1, 1],
    [1, 2],
  ],
  7: [
    [0, 2],
    [1, 0],
    [1, 1],
    [1, 2],
  ],
}
