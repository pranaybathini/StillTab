import { useCallback, useEffect, useRef, useState } from 'react'
import { Undo2 } from 'lucide-react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { bestScore, offerScore } from './best'
import { GameBar } from './GameBar'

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
/** Tiles warm up from the panel colour toward the accent as they grow. */
const tileStyle = (v: number) => {
  if (!v) return {}
  const step = Math.min(11, Math.log2(v))
  return {
    background: `color-mix(in oklab, var(--st-accent) ${8 + step * 8}%, var(--st-surface-sunken))`,
    color: step > 6 ? 'var(--st-accent-fg)' : undefined,
  }
}

export function Game2048() {
  const [board, setBoard] = useState(() => g2048.start(Math.random))
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => bestScore('2048') ?? 0)
  const [prev, setPrev] = useState<{ board: number[]; score: number } | null>(null)
  const over = !g2048.canMove(board)
  const ref = useRef<HTMLDivElement>(null)

  const go = useCallback(
    (d: games.g2048.Dir) => {
      const r = g2048.move(board, d)
      if (!r.moved) return
      const next = score + r.gained
      setPrev({ board, score })
      setBoard(g2048.spawn(r.board, Math.random))
      setScore(next)
      if (offerScore('2048', next)) setBest(next)
    },
    [board, score],
  )
  useEffect(() => ref.current?.focus(), [])

  // Swipes on touch screens and trackpads that send pointer drags.
  const start = useRef<{ x: number; y: number } | null>(null)
  return (
    <div className="grid justify-items-center gap-4">
      <GameBar
        stats={[
          ['Score', score],
          ['Best', best],
        ]}
        onNew={() => (setBoard(g2048.start(Math.random)), setScore(0), setPrev(null))}
      >
        <button
          type="button"
          disabled={!prev}
          onClick={() => prev && (setBoard(prev.board), setScore(prev.score), setPrev(null))}
          className="flex h-9 items-center gap-1.5 rounded-full bg-surface-sunken px-3 text-sm text-fg-muted transition-colors enabled:hover:text-fg disabled:opacity-40"
        >
          <Undo2 size={14} aria-hidden /> Undo
        </button>
      </GameBar>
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
        className="relative grid w-[min(24rem,80vw)] touch-none grid-cols-4 gap-2 rounded-[18px] bg-surface-sunken p-2 outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
        {(over || g2048.won(board)) && (
          <div className="absolute inset-0 grid place-items-center rounded-[18px] bg-surface-strong/85 text-center">
            <p className="font-display text-2xl text-fg">{over ? 'No moves left' : 'You reached 2048!'}</p>
          </div>
        )}
      </div>
      <p className="text-sm text-fg-subtle">Arrow keys or swipe. Equal tiles merge.</p>
    </div>
  )
}
