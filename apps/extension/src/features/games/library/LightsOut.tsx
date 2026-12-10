import { useEffect, useState } from 'react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { useRng } from './shared/useRng'

const { lights } = games
const SIZE = { easy: { n: 4, presses: 5 }, medium: { n: 5, presses: 8 }, hard: { n: 6, presses: 14 } } as const

export default function LightsOut({ difficulty, seed, paused, onFinish }: GameProps) {
  const { n, presses } = SIZE[difficulty]
  const rng = useRng(seed)
  const [b, setB] = useState(() => lights.scramble(n, rng, presses))
  const [moves, setMoves] = useState(0)
  const won = lights.solved(b)
  useEffect(() => {
    if (!won) return
    const t = window.setTimeout(() => onFinish({ outcome: 'win', score: moves, perfect: moves <= presses }), 500)
    return () => window.clearTimeout(t)
  }, [won]) // eslint-disable-line react-hooks/exhaustive-deps
  const on = b.filter(Boolean).length
  return (
    <div className="grid justify-items-center gap-4">
      <Hud
        stats={[
          ['Moves', moves],
          ['Lights on', on],
        ]}
      />
      <div className="grid w-full max-w-[24rem] gap-2 rounded-[18px] bg-black/25 p-2" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
        {b.map((lit, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Light ${i + 1}, ${lit ? 'on' : 'off'}`}
            aria-pressed={lit}
            disabled={won || paused}
            onClick={() => (setB((x) => lights.press(x, n, i)), setMoves((m) => m + 1))}
            className={cn(
              'aspect-square rounded-[14px] transition-[background-color,box-shadow] duration-300',
              lit ? 'bg-accent shadow-[0_0_22px_color-mix(in_oklab,var(--st-accent)_55%,transparent)]' : 'bg-fg/[0.07] hover:bg-fg/[0.12]',
            )}
          />
        ))}
      </div>
      <p className="text-sm text-fg-subtle">Pressing a light flips it and its four neighbours.</p>
    </div>
  )
}
