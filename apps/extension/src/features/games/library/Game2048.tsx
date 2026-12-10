import { useCallback, useEffect, useRef, useState } from 'react'
import { Flag, Undo2 } from 'lucide-react'
import { arcade, games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { Hud, Pill } from './shared/Hud'
import { useRng } from './shared/useRng'

const { g2048 } = games
const KEYS: Record<string, games.g2048.Dir> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
}
/** Undos allowed per difficulty. */
const UNDOS = { easy: Infinity, medium: 3, hard: 0 } as const

const tileStyle = (v: number) => {
  if (!v) return {}
  const step = Math.min(11, Math.log2(v))
  return {
    background: `color-mix(in oklab, var(--st-accent) ${8 + step * 8}%, var(--st-surface-sunken))`,
    color: step > 6 ? 'var(--st-accent-fg)' : undefined,
  }
}

export default function Game2048({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const par = arcade.gameMeta('2048')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const [board, setBoard] = useState(() => g2048.start(rng))
  const [score, setScore] = useState(0)
  const [prev, setPrev] = useState<{ board: number[]; score: number } | null>(null)
  const [undos, setUndos] = useState(UNDOS[difficulty])
  const over = !g2048.canMove(board)
  const ref = useRef<HTMLDivElement>(null)
  const ended = useRef(false)
  const top = Math.max(...board)

  const finish = useCallback(() => {
    if (ended.current) return
    ended.current = true
    onFinish({ outcome: score >= par ? 'win' : 'loss', score, level: Math.log2(Math.max(2, top)) })
  }, [onFinish, score, par, top])

  useEffect(() => {
    if (over) finish()
  }, [over, finish])
  useEffect(() => ref.current?.focus(), [])

  const go = useCallback(
    (d: games.g2048.Dir) => {
      if (paused || over) return
      const r = g2048.move(board, d)
      if (!r.moved) return
      setPrev({ board, score })
      setBoard(g2048.spawn(r.board, rng))
      setScore(score + r.gained)
    },
    [board, score, paused, over, rng],
  )
  const start = useRef<{ x: number; y: number } | null>(null)
  const canUndo = !!prev && undos > 0

  return (
    <div className="grid justify-items-center gap-4">
      <Hud
        stats={[
          ['Score', score],
          ['Goal', par],
        ]}
      >
        <Pill
          disabled={!canUndo}
          onClick={() => prev && (setBoard(prev.board), setScore(prev.score), setPrev(null), setUndos((u) => u - 1))}
        >
          <Undo2 size={14} aria-hidden /> Undo{Number.isFinite(undos) ? ` (${undos})` : ''}
        </Pill>
        <Pill onClick={finish}>
          <Flag size={14} aria-hidden /> End game
        </Pill>
      </Hud>
      <div
        ref={ref}
        tabIndex={0}
        aria-label="2048 board. Use the arrow keys."
        onKeyDown={(e) => {
          const d = KEYS[e.key]
          if (!d) return
          e.preventDefault()
          go(d)
        }}
        onPointerDown={(e) => (start.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const s = start.current
          start.current = null
          if (!s) return
          const dx = e.clientX - s.x
          const dy = e.clientY - s.y
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
          go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up')
        }}
        className="relative grid w-full max-w-[24rem] touch-none grid-cols-4 gap-2 rounded-[18px] bg-surface-sunken p-2 outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {board.map((v, i) => (
          <div
            key={i}
            className={cn(
              'grid aspect-square place-items-center rounded-[12px] font-display font-semibold text-fg tabular-nums',
              v >= 1024 ? 'text-xl' : v >= 128 ? 'text-2xl' : 'text-3xl',
              !v && 'bg-fg/5',
            )}
            style={tileStyle(v)}
          >
            {v || ''}
          </div>
        ))}
      </div>
      <p className="text-sm text-fg-subtle">Reach {par.toLocaleString()} points to win the run. The game ends when no move is left.</p>
    </div>
  )
}
