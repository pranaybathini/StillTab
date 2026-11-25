import { useEffect, useState } from 'react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { bestScore, offerScore } from './best'
import { GameBar } from './GameBar'

const SYMBOLS = ['🌿', '🌊', '🌙', '⛰️', '🌸', '🍂', '☀️', '❄️'] as const
const deal = () => games.memory.deck(SYMBOLS, 8, Math.random)

export function MemoryGame() {
  const [cards, setCards] = useState(deal)
  const [matched, setMatched] = useState<Set<number>>(new Set())
  const [up, setUp] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [best, setBest] = useState(() => bestScore('memory'))
  const done = matched.size === cards.length

  useEffect(() => {
    if (up.length !== 2) return
    const [a, b] = up
    const t = window.setTimeout(
      () => {
        if (cards[a] === cards[b]) setMatched((m) => new Set([...m, a, b]))
        setUp([])
      },
      cards[a] === cards[b] ? 250 : 800,
    )
    return () => window.clearTimeout(t)
  }, [up, cards])
  useEffect(() => {
    if (done && offerScore('memory', moves, true)) setBest(moves)
  }, [done]) // eslint-disable-line react-hooks/exhaustive-deps

  const flip = (i: number) => {
    if (up.length === 2 || up.includes(i) || matched.has(i)) return
    if (up.length === 1) setMoves((m) => m + 1)
    setUp((u) => [...u, i])
  }

  return (
    <div className="grid justify-items-center gap-4">
      <GameBar
        stats={[
          ['Moves', moves],
          ['Best', best ?? '–'],
        ]}
        onNew={() => (setCards(deal()), setMatched(new Set()), setUp([]), setMoves(0))}
      />
      <div className="grid w-[min(24rem,84vw)] grid-cols-4 gap-2">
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
      <p className="h-7 font-display text-xl text-fg">{done ? `All pairs in ${moves} moves` : 'Find the pairs'}</p>
    </div>
  )
}
