import { Flame } from 'lucide-react'
import { arcade } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { useArcade } from '@/state/arcadeStore'

/** Level, XP bar and streak. Quiet: no fanfare unless something just happened. */
export function PlayerCard({ className }: { className?: string }) {
  const s = useArcade((x) => x.state)
  const lv = arcade.levelFor(s.xp)
  const run = arcade.currentStreak(s, new Date())
  return (
    <div className={cn('flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[22px] bg-surface-sunken/80 px-5 py-4', className)}>
      <div className="flex items-center gap-3">
        <span
          className="grid size-12 place-items-center rounded-full bg-accent/15 font-display text-xl text-accent tabular-nums"
          aria-hidden
        >
          {lv.level}
        </span>
        <div className="grid">
          <span className="text-sm font-semibold text-fg">Level {lv.level}</span>
          <span className="text-xs text-fg-subtle tabular-nums">
            {lv.level >= arcade.MAX_LEVEL ? `${s.xp.toLocaleString()} XP` : `${lv.into} / ${lv.need} XP to level ${lv.level + 1}`}
          </span>
        </div>
      </div>
      <div
        className="h-2 min-w-32 flex-1 overflow-hidden rounded-full bg-black/25"
        role="progressbar"
        aria-label="Progress to the next level"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(lv.fraction * 100)}
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-700 ease-calm"
          style={{ width: `${Math.round(lv.fraction * 100)}%` }}
        />
      </div>
      <span
        className={cn(
          'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm',
          run ? 'bg-[#e8a65a]/15 text-[#f0c08a]' : 'bg-black/20 text-fg-subtle',
        )}
      >
        <Flame size={15} aria-hidden />
        {run ? `${run} day${run === 1 ? '' : 's'}` : 'No streak yet'}
      </span>
    </div>
  )
}
