import { useEffect, useState } from 'react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { useRng } from './shared/useRng'

const { slide } = games
const SIZE = { easy: { n: 3, shuffle: 40 }, medium: { n: 3, shuffle: 160 }, hard: { n: 4, shuffle: 260 } } as const

export default function SlidePuzzle({ difficulty, seed, paused, onFinish }: GameProps) {
  const { n, shuffle } = SIZE[difficulty]
  const rng = useRng(seed)
  const [b, setB] = useState(() => {
    let s = slide.shuffled(n, rng, shuffle)
    while (slide.isSolved(s, n)) s = slide.shuffled(n, rng, shuffle)
    return s
  })
  const [moves, setMoves] = useState(0)
  const won = slide.isSolved(b, n)

  const tap = (i: number) => {
    if (won || paused) return
    const next = slide.slideTile(b, n, i)
    if (!next) return
    setB(next)
    setMoves((m) => m + 1)
  }
  useEffect(() => {
    if (!won) return
    const t = window.setTimeout(() => onFinish({ outcome: 'win', score: moves }), 500)
    return () => window.clearTimeout(t)
  }, [won]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const gap = b.indexOf(0)
      const d = { ArrowUp: n, ArrowDown: -n, ArrowLeft: 1, ArrowRight: -1 }[e.key]
      if (d === undefined) return
      e.preventDefault()
      const i = gap + d
      if (i < 0 || i >= n * n || (Math.abs(d) === 1 && Math.floor(i / n) !== Math.floor(gap / n))) return
      tap(i)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="grid justify-items-center gap-4">
      <Hud stats={[['Moves', moves]]} />
      <div className="grid w-full max-w-[24rem] gap-2 rounded-[18px] bg-black/25 p-2" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
        {b.map((v, i) => (
          <button
            key={v || 'gap'}
            type="button"
            disabled={!v}
            aria-label={v ? `Tile ${v}` : 'Empty'}
            onClick={() => tap(i)}
            className={cn(
              'aspect-square rounded-[14px] font-display text-3xl transition-colors duration-200',
              v ? (v === slide.goal(n)[i] ? 'bg-accent/70 text-accent-fg' : 'bg-surface-hover text-fg hover:bg-fg/20') : 'bg-transparent',
            )}
          >
            {v || ''}
          </button>
        ))}
      </div>
      <p className="text-sm text-fg-subtle">Click a tile next to the gap, or use the arrow keys.</p>
    </div>
  )
}
