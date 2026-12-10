import { useEffect, useRef, useState } from 'react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { useRng } from './shared/useRng'

const { connect4: c4 } = games
/** How many moves ahead Stilltab looks. Easy also slips now and then. */
const DEPTH = { easy: 1, medium: 3, hard: 5 } as const

export default function ConnectFour({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const [b, setB] = useState<games.connect4.C4>(c4.empty)
  const [turn, setTurn] = useState<1 | 2>(1)
  const [hover, setHover] = useState<number | null>(null)
  const [moves, setMoves] = useState(0)
  const res = c4.result(b)
  const line = res && res !== 'draw' ? new Set(res.line) : new Set<number>()
  const ended = useRef(false)

  useEffect(() => {
    if (res || turn !== 2 || paused) return
    const t = window.setTimeout(() => {
      let col = c4.bestColumn(b, 2, DEPTH[difficulty], rng)
      if (difficulty === 'easy' && rng() < 0.25) {
        const open = Array.from({ length: c4.COLS }, (_, i) => i).filter((i) => c4.drop(b, i, 2))
        col = open[Math.floor(rng() * open.length)] ?? col
      }
      const next = col >= 0 ? c4.drop(b, col, 2) : null
      if (next) setB(next)
      setTurn(1)
    }, 450)
    return () => window.clearTimeout(t)
  }, [turn, b, res, difficulty, paused, rng])

  useEffect(() => {
    if (!res || ended.current) return
    ended.current = true
    const t = window.setTimeout(() => onFinish({ outcome: res !== 'draw' && res.who === 1 ? 'win' : 'loss', score: moves }), 1100)
    return () => window.clearTimeout(t)
  }, [res]) // eslint-disable-line react-hooks/exhaustive-deps

  const play = (col: number) => {
    if (res || turn !== 1 || paused) return
    const next = c4.drop(b, col, 1)
    if (!next) return
    setB(next)
    setMoves((m) => m + 1)
    setTurn(2)
  }

  return (
    <div className="grid justify-items-center gap-4">
      <Hud stats={[['Your moves', moves]]} />
      <div className="grid w-full max-w-[28rem] grid-cols-7 gap-1.5 rounded-[18px] bg-black/25 p-2" onPointerLeave={() => setHover(null)}>
        {Array.from({ length: c4.COLS }, (_, col) => (
          <button
            key={col}
            type="button"
            aria-label={`Drop in column ${col + 1}`}
            disabled={!!res || turn !== 1}
            onClick={() => play(col)}
            onPointerEnter={() => setHover(col)}
            onFocus={() => setHover(col)}
            className="grid gap-1.5 rounded-[12px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent enabled:hover:bg-fg/[0.06]"
          >
            {Array.from({ length: c4.ROWS }, (_, r) => {
              const i = r * c4.COLS + col
              const v = b[i]
              const ghost = !v && hover === col && turn === 1 && !res && c4.drop(b, col, 1)?.[i] === 1
              return (
                <span
                  key={r}
                  className={cn(
                    'aspect-square rounded-full transition-colors duration-200',
                    v === 1 ? 'bg-accent' : v === 2 ? 'bg-[#e8dcc3]' : ghost ? 'bg-accent/30' : 'bg-fg/[0.07]',
                    line.has(i) && 'ring-2 ring-fg ring-offset-2 ring-offset-transparent',
                  )}
                />
              )
            })}
          </button>
        ))}
      </div>
      <p className="h-7 font-display text-xl text-fg">
        {res === 'draw' ? 'A draw' : res ? (res.who === 1 ? 'You win!' : 'Stilltab wins') : turn === 1 ? 'Your move' : 'Thinking…'}
      </p>
    </div>
  )
}
