import { useEffect, useState } from 'react'
import { games } from '@stilltab/core'
import { cn, Segmented } from '@stilltab/ui'
import { bestScore, offerScore } from './best'
import { GameBar } from './GameBar'

const { slide } = games

export function SlidePuzzle() {
  const [n, setN] = useState<3 | 4>(3)
  const [b, setB] = useState(() => slide.shuffled(3, Math.random))
  const [moves, setMoves] = useState(0)
  const [best, setBest] = useState(() => bestScore('slide-3'))
  const won = slide.isSolved(b, n)

  const fresh = (size: 3 | 4) => {
    setN(size)
    setB(slide.shuffled(size, Math.random))
    setMoves(0)
    setBest(bestScore(`slide-${size}`))
  }
  const tap = (i: number) => {
    const next = slide.slideTile(b, n, i)
    if (!next || won) return
    setB(next)
    setMoves((m) => m + 1)
  }
  useEffect(() => {
    if (won && moves && offerScore(`slide-${n}`, moves, true)) setBest(moves)
  }, [won]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // An arrow moves the tile the gap would swallow from that side.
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
      <GameBar
        stats={[
          ['Moves', moves],
          ['Best', best ?? '–'],
        ]}
        onNew={() => fresh(n)}
      >
        <div className="w-32">
          <Segmented<'3' | '4'>
            label="Size"
            size="sm"
            value={String(n) as '3' | '4'}
            onChange={(v) => fresh(Number(v) as 3 | 4)}
            options={[
              { value: '3', label: '3×3' },
              { value: '4', label: '4×4' },
            ]}
          />
        </div>
      </GameBar>
      <div className="grid w-[min(24rem,84vw)] gap-2 rounded-[18px] bg-black/25 p-2" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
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
      <p className="h-7 font-display text-xl text-fg">{won ? `Solved in ${moves} moves` : 'Put the numbers in order'}</p>
      <p className="text-sm text-fg-subtle">Click a tile next to the gap, or use the arrow keys.</p>
    </div>
  )
}
