import { useEffect, useState } from 'react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { bestScore, offerScore } from './best'
import { GameBar } from './GameBar'

const { lights } = games
const N = 5

export function LightsOut() {
  const [b, setB] = useState(() => lights.scramble(N, Math.random))
  const [moves, setMoves] = useState(0)
  const [best, setBest] = useState(() => bestScore('lights'))
  const won = lights.solved(b)

  useEffect(() => {
    if (won && moves && offerScore('lights', moves, true)) setBest(moves)
  }, [won]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="grid justify-items-center gap-4">
      <GameBar
        stats={[
          ['Moves', moves],
          ['Best', best ?? '–'],
        ]}
        onNew={() => (setB(lights.scramble(N, Math.random)), setMoves(0))}
      />
      <div className="grid w-[min(24rem,84vw)] grid-cols-5 gap-2 rounded-[18px] bg-black/25 p-2">
        {b.map((on, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Light ${i + 1}, ${on ? 'on' : 'off'}`}
            aria-pressed={on}
            disabled={won}
            onClick={() => (setB((x) => lights.press(x, N, i)), setMoves((m) => m + 1))}
            className={cn(
              'aspect-square rounded-[14px] transition-[background-color,box-shadow] duration-300',
              on ? 'bg-accent shadow-[0_0_22px_color-mix(in_oklab,var(--st-accent)_55%,transparent)]' : 'bg-fg/[0.07] hover:bg-fg/[0.12]',
            )}
          />
        ))}
      </div>
      <p className="h-7 font-display text-xl text-fg">{won ? `All dark in ${moves} moves` : 'Switch every light off'}</p>
      <p className="text-sm text-fg-subtle">Pressing a light flips it and its four neighbours.</p>
    </div>
  )
}
