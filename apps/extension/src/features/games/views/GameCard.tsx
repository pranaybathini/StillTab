import { useMemo } from 'react'
import { arcade } from '@stilltab/core'
import { useArcade } from '@/state/arcadeStore'
import { formatScore } from '../platform/format'
import type { GameDef } from '../platform/types'
import { GameArt } from './GameArt'

/** One game in a grid or row. The whole card is the button. */
export function GameCard({ def, onPlay, compact = false }: { def: GameDef; onPlay: () => void; compact?: boolean }) {
  const meta = arcade.gameMeta(def.id) as arcade.GameMeta
  // Select the stable state, then derive: a selector that builds a new object each call makes the store loop forever.
  const state = useArcade((s) => s.state)
  const head = useMemo(() => arcade.headlineBest(state, def.id), [state, def.id])
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={`${meta.name}. ${meta.blurb}`}
      className="group grid h-full w-full overflow-hidden rounded-[22px] bg-surface-sunken/80 text-left transition-[background-color,transform] duration-300 ease-calm hover:-translate-y-0.5 hover:bg-surface-hover active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-accent"
    >
      <div className="overflow-hidden">
        <GameArt
          def={def}
          className={`${compact ? 'h-24' : 'h-32'} w-full transition-transform duration-500 ease-calm group-hover:scale-[1.03]`}
        />
      </div>
      <div className="grid gap-0.5 p-4">
        <span className="text-base font-semibold text-fg">{meta.name}</span>
        <span className="text-sm text-fg-muted">{meta.blurb}</span>
        {head && (
          <span className="pt-1 text-xs text-fg-subtle tabular-nums">
            Best {formatScore(def, def.id, head.best)}
            {meta.tiers ? ` · ${head.difficulty}` : ''}
          </span>
        )}
      </div>
    </button>
  )
}
