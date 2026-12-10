import { arcade, localDay } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { useArcade } from '@/state/arcadeStore'
import { DIFFICULTY_LABEL, dayLabel, formatPlaytime, formatScore } from '../platform/format'
import { defById } from '../platform/registry'

const shift = (day: string, by: number) => {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() + by)
  return localDay(d)
}

export function Stats() {
  const s = useArcade((x) => x.state)
  const today = localDay(new Date())
  const lv = arcade.levelFor(s.xp)
  const days = Array.from({ length: 14 }, (_, i) => shift(today, i - 13))
  const peak = Math.max(1, ...days.map((d) => s.activity[d]?.seconds ?? 0))
  const rows = Object.entries(s.games)
    .filter(([id]) => arcade.gameMeta(id))
    .sort(([, a], [, b]) => b.lastAt - a.lastAt)
  const rate = s.plays ? Math.round((s.wins / s.plays) * 100) : 0

  if (!s.plays && !rows.length) {
    return (
      <p className="rounded-[22px] bg-surface-sunken/80 p-8 text-center text-fg-muted">
        Nothing here yet. Play a game and your scores, time and progress will show up on this page.
      </p>
    )
  }

  return (
    <div className="grid gap-8">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" aria-label="Overall">
        {[
          ['Level', String(lv.level)],
          ['Total XP', s.xp.toLocaleString()],
          ['Games played', s.plays.toLocaleString()],
          ['Games won', `${s.wins.toLocaleString()}${s.plays ? ` · ${rate}%` : ''}`],
          ['Time played', formatPlaytime(s.seconds)],
          ['Longest streak', `${s.longestStreak} day${s.longestStreak === 1 ? '' : 's'}`],
        ].map(([k, v]) => (
          <li key={k} className="grid gap-0.5 rounded-[18px] bg-surface-sunken/80 px-4 py-3">
            <span className="text-xs text-fg-subtle">{k}</span>
            <span className="text-lg font-semibold text-fg tabular-nums">{v}</span>
          </li>
        ))}
      </ul>

      <section aria-label="Activity" className="grid gap-3 rounded-[22px] bg-surface-sunken/80 p-5">
        <h2 className="font-display text-xl text-fg">Last 14 days</h2>
        <ul className="flex h-28 items-end gap-1.5">
          {days.map((d) => {
            const a = s.activity[d]
            const h = a ? Math.max(8, Math.round((a.seconds / peak) * 100)) : 4
            return (
              <li
                key={d}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                title={`${dayLabel(d, today)}: ${a ? `${a.plays} game${a.plays === 1 ? '' : 's'}, ${formatPlaytime(a.seconds)}` : 'no games'}`}
              >
                <div className={cn('w-full rounded-md', a ? 'bg-accent/80' : 'bg-black/25')} style={{ height: `${h}%` }} />
                <span className="text-[10px] text-fg-subtle tabular-nums">{Number(d.slice(8))}</span>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-label="By game" className="grid gap-3">
        <h2 className="font-display text-xl text-fg">By game</h2>
        <div className="overflow-x-auto rounded-[22px] bg-surface-sunken/80">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="text-xs text-fg-subtle">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Game
                </th>
                <th scope="col" className="px-2 py-3 font-medium">
                  Played
                </th>
                <th scope="col" className="px-2 py-3 font-medium">
                  Won
                </th>
                <th scope="col" className="px-2 py-3 font-medium">
                  Time
                </th>
                <th scope="col" className="px-2 py-3 font-medium">
                  Best score
                </th>
                <th scope="col" className="px-2 py-3 font-medium">
                  Highest level
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([id, g]) => {
                const meta = arcade.gameMeta(id)!
                const def = defById(id)
                const bests = (['easy', 'medium', 'hard'] as const).flatMap((d) =>
                  g.tiers[d]?.best !== undefined
                    ? [`${meta.tiers ? `${DIFFICULTY_LABEL[d]} ` : ''}${formatScore(def, id, g.tiers[d]!.best!)}`]
                    : [],
                )
                return (
                  <tr key={id} className="border-t border-line align-top">
                    <th scope="row" className="px-4 py-3 font-medium text-fg">
                      {meta.name}
                    </th>
                    <td className="px-2 py-3 tabular-nums">{g.plays}</td>
                    <td className="px-2 py-3 tabular-nums">{g.wins}</td>
                    <td className="px-2 py-3 tabular-nums">{formatPlaytime(g.seconds)}</td>
                    <td className="px-2 py-3 text-fg-muted tabular-nums">
                      {bests.length ? bests.map((b) => <div key={b}>{b}</div>) : '—'}
                    </td>
                    <td className="px-2 py-3 tabular-nums">{g.highestLevel || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {s.recent.length > 0 && (
        <section aria-label="Recent games" className="grid gap-3">
          <h2 className="font-display text-xl text-fg">Recent games</h2>
          <ul className="grid gap-1.5">
            {[...s.recent]
              .reverse()
              .slice(0, 10)
              .map((r, i) => (
                <li
                  key={`${r.at}-${i}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-field bg-surface-sunken/60 px-4 py-2 text-sm"
                >
                  <span className="min-w-28 font-medium text-fg">{arcade.gameMeta(r.game)?.name ?? r.game}</span>
                  <span className="text-fg-muted">{arcade.gameMeta(r.game)?.tiers ? DIFFICULTY_LABEL[r.difficulty] : ''}</span>
                  <span className={r.outcome === 'win' ? 'text-accent' : 'text-fg-subtle'}>{r.outcome === 'win' ? 'Win' : 'Loss'}</span>
                  <span className="tabular-nums text-fg-muted">{formatScore(defById(r.game), r.game, r.score)}</span>
                  <span className="ml-auto text-xs text-fg-subtle">{dayLabel(localDay(new Date(r.at)), today)}</span>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  )
}
