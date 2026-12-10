import { Flame } from 'lucide-react'
import { arcade, localDay } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { useArcade } from '@/state/arcadeStore'
import { dayLabel } from '../platform/format'
import type { DailyPlay } from '../platform/GameShell'
import type { GameDef } from '../platform/types'
import { DailyCard } from './Home'
import { achievementIcon } from './icons'

const shift = (day: string, by: number) => {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() + by)
  return localDay(d)
}

export function Challenges({ onPlay }: { onPlay: (d: GameDef, daily?: DailyPlay) => void }) {
  const state = useArcade((s) => s.state)
  const now = new Date()
  const today = localDay(now)
  const run = arcade.currentStreak(state, now)
  const week = arcade.weeklyChallenge(today)
  const wp = arcade.weeklyProgress(week, state.activity)
  const days = Array.from({ length: 14 }, (_, i) => shift(today, i - 13))
  const earned = arcade.ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length

  return (
    <div className="grid gap-8">
      <DailyCard onPlay={onPlay} />

      <section aria-label="Streak and history" className="grid gap-4 rounded-[22px] bg-surface-sunken/80 p-5">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <div className="grid">
            <span className="flex items-center gap-1.5 text-2xl font-semibold text-fg tabular-nums">
              <Flame size={20} aria-hidden className={run ? 'text-[#f0c08a]' : 'text-fg-subtle'} /> {run}
            </span>
            <span className="text-xs text-fg-subtle">Current streak, days</span>
          </div>
          <div className="grid">
            <span className="text-2xl font-semibold text-fg tabular-nums">{state.longestStreak}</span>
            <span className="text-xs text-fg-subtle">Longest streak</span>
          </div>
          <div className="grid">
            <span className="text-2xl font-semibold text-fg tabular-nums">{Object.keys(state.daily).length}</span>
            <span className="text-xs text-fg-subtle">Challenges done</span>
          </div>
        </div>
        <ul className="flex flex-wrap gap-1.5" aria-label="Last 14 days">
          {days.map((d) => {
            const e = state.daily[d]
            const name = e ? arcade.gameMeta(e.game)?.name : undefined
            return (
              <li
                key={d}
                title={`${dayLabel(d, today)}${name ? `: ${name}` : e ? '' : ': not done'}`}
                aria-label={`${dayLabel(d, today)}: ${e ? `done${name ? `, ${name}` : ''}` : 'not done'}`}
                className={cn(
                  'grid size-8 place-items-center rounded-lg text-[11px] tabular-nums',
                  e
                    ? 'bg-accent text-accent-fg'
                    : d === today
                      ? 'bg-black/25 text-fg-muted outline outline-1 outline-line-strong'
                      : 'bg-black/25 text-fg-subtle',
                )}
              >
                {Number(d.slice(8))}
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-label="Weekly challenge" className="grid gap-2 rounded-[22px] bg-surface-sunken/80 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl text-fg">This week: {week.title.toLowerCase()}</h2>
          <span className="text-sm text-fg-muted tabular-nums">
            {wp.have} / {wp.need}
          </span>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-black/25"
          role="progressbar"
          aria-label="Weekly challenge progress"
          aria-valuemin={0}
          aria-valuemax={wp.need}
          aria-valuenow={wp.have}
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-700 ease-calm"
            style={{ width: `${(wp.have / wp.need) * 100}%` }}
          />
        </div>
        <p className="text-xs text-fg-subtle">
          {wp.done ? 'Done. A new one starts on Monday.' : 'Resets on Monday. Counts every game you play.'}
        </p>
      </section>

      <section aria-label="Achievements" className="grid gap-3">
        <h2 className="font-display text-xl text-fg">
          Achievements{' '}
          <span className="text-sm text-fg-subtle">
            {earned} of {arcade.ACHIEVEMENTS.length}
          </span>
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {arcade.ACHIEVEMENTS.map((a) => {
            const at = state.achievements[a.id]
            const p = arcade.achievementProgress(state, a)
            const Icon = achievementIcon(a.icon)
            return (
              <li key={a.id} className={cn('flex items-start gap-3 rounded-[18px] p-4', at ? 'bg-accent/10' : 'bg-surface-sunken/70')}>
                <span
                  className={cn(
                    'grid size-10 shrink-0 place-items-center rounded-full',
                    at ? 'bg-accent/20 text-accent' : 'bg-black/25 text-fg-subtle',
                  )}
                >
                  <Icon size={18} />
                </span>
                <div className="grid min-w-0 flex-1 gap-1">
                  <span className="text-sm font-semibold text-fg">{a.name}</span>
                  <span className="text-xs text-fg-muted">{a.description}</span>
                  {at ? (
                    <span className="text-xs text-accent">Unlocked {new Date(at).toLocaleDateString()}</span>
                  ) : (
                    <div className="grid gap-1 pt-1">
                      <div
                        className="h-1.5 overflow-hidden rounded-full bg-black/25"
                        role="progressbar"
                        aria-label={`${a.name} progress`}
                        aria-valuemin={0}
                        aria-valuemax={p.need}
                        aria-valuenow={p.have}
                      >
                        <div className="h-full rounded-full bg-fg/40" style={{ width: `${(p.have / p.need) * 100}%` }} />
                      </div>
                      <span className="text-[11px] text-fg-subtle tabular-nums">
                        {p.have} / {p.need}
                      </span>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
