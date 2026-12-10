import { useEffect, useState } from 'react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { useRng } from './shared/useRng'

const SYMBOLS = ['🌿', '🌊', '🌙', '⛰️', '🌸', '🍂', '☀️', '❄️', '🔥', '🌵', '🍄', '🦋'] as const
const PAIRS = { easy: 6, medium: 8, hard: 12 } as const
const COLS = { easy: 4, medium: 4, hard: 6 } as const

export default function MemoryGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const pairs = PAIRS[difficulty]
  const [cards] = useState(() => games.memory.deck(SYMBOLS, pairs, rng))
  const [matched, setMatched] = useState<Set<number>>(new Set())
  const [up, setUp] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [misses, setMisses] = useState(0)
  const done = matched.size === cards.length

  useEffect(() => {
    if (up.length !== 2 || paused) return
    const [a, b] = up
    const hit = cards[a] === cards[b]
    const t = window.setTimeout(
      () => {
        if (hit) setMatched((m) => new Set([...m, a, b]))
        else setMisses((n) => n + 1)
        setUp([])
      },
      hit ? 250 : 800,
    )
    return () => window.clearTimeout(t)
  }, [up, cards, paused])

  useEffect(() => {
    if (!done) return
    const t = window.setTimeout(() => onFinish({ outcome: 'win', score: moves, perfect: misses === 0 }), 600)
    return () => window.clearTimeout(t)
  }, [done]) // eslint-disable-line react-hooks/exhaustive-deps

  const flip = (i: number) => {
    if (paused || up.length === 2 || up.includes(i) || matched.has(i)) return
    if (up.length === 1) setMoves((m) => m + 1)
    setUp((u) => [...u, i])
  }

  return (
    <div className="grid justify-items-center gap-4">
      <Hud
        stats={[
          ['Moves', moves],
          ['Pairs', `${matched.size / 2} / ${pairs}`],
        ]}
      />
      <div className="grid w-full max-w-[26rem] gap-2" style={{ gridTemplateColumns: `repeat(${COLS[difficulty]}, 1fr)` }}>
        {cards.map((c, i) => {
          const shown = up.includes(i) || matched.has(i)
          return (
            <button
              key={i}
              type="button"
              aria-label={shown ? c : 'Hidden card'}
              onClick={() => flip(i)}
              className={cn(
                'grid aspect-square place-items-center rounded-[14px] text-3xl transition-[background-color,transform] duration-200',
                shown ? 'bg-surface-hover' : 'bg-accent/80 hover:-translate-y-0.5',
                matched.has(i) && 'opacity-60',
              )}
            >
              {shown ? c : ''}
            </button>
          )
        })}
      </div>
      <p className="text-sm text-fg-subtle">Turn two cards at a time. Fewer moves is better.</p>
    </div>
  )
}
