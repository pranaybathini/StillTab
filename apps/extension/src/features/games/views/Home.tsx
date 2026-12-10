import { ArrowRight, Check } from 'lucide-react'
import { arcade, localDay } from '@stilltab/core'
import { Button } from '@stilltab/ui'
import { useArcade } from '@/state/arcadeStore'
import { DIFFICULTY_LABEL } from '../platform/format'
import { DEFS, POPULAR, defById, metaOf, todayChallenge } from '../platform/registry'
import type { DailyPlay } from '../platform/GameShell'
import type { GameDef } from '../platform/types'
import { GameArt } from './GameArt'
import { GameCard } from './GameCard'
import { PlayerCard } from './PlayerCard'

type Play = (def: GameDef, daily?: DailyPlay) => void

export function Home({ onPlay }: { onPlay: Play }) {
  const state = useArcade((s) => s.state)
  const recent = [...new Set([...state.recent].reverse().map((r) => r.game))]
    .map(defById)
    .filter((d): d is GameDef => !!d)
    .slice(0, 6)
  const popular = POPULAR.map(defById)
    .filter((d): d is GameDef => !!d && !recent.slice(0, 3).includes(d))
    .slice(0, 4)
  return (
    <div className="grid gap-8">
      <PlayerCard />
      <DailyCard onPlay={onPlay} />
      {recent.length > 0 && (
        <Row title="Pick up where you left off">
          {recent.map((d) => (
            <GameCard key={d.id} def={d} onPlay={() => onPlay(d)} compact />
          ))}
        </Row>
      )}
      <Row title={recent.length ? 'Popular' : 'Good places to start'}>
        {(popular.length ? popular : DEFS.slice(0, 4)).map((d) => (
          <GameCard key={d.id} def={d} onPlay={() => onPlay(d)} />
        ))}
      </Row>
    </div>
  )
}

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3" aria-label={title}>
      <h2 className="font-display text-xl text-fg">{title}</h2>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 [&>*]:min-w-0">
        {Array.isArray(children) ? children.map((c, i) => <li key={i}>{c}</li>) : <li>{children}</li>}
      </ul>
    </section>
  )
}

export function DailyCard({ onPlay }: { onPlay: Play }) {
  const state = useArcade((s) => s.state)
  const c = todayChallenge()
  const def = c ? defById(c.game) : undefined
  if (!c || !def) return null
  const done = state.daily[c.day]
  const meta = metaOf(c.game)
  const week = arcade.weeklyChallenge(c.day)
  const wp = arcade.weeklyProgress(week, state.activity)
  return (
    <section
      aria-label="Daily challenge"
      className="grid overflow-hidden rounded-[26px] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--st-accent)_28%,transparent)] sm:grid-cols-[1.2fr_1fr]"
      style={{
        background:
          'radial-gradient(120% 140% at 0% 0%, color-mix(in oklab, var(--st-accent) 22%, transparent), transparent 60%), color-mix(in oklab, var(--st-surface-sunken) 80%, transparent)',
      }}
    >
      <div className="grid content-between gap-6 p-6">
        <div className="grid gap-1.5">
          <span className="text-xs tracking-wide text-accent uppercase">Daily challenge</span>
          <h2 className="flex items-center gap-2 font-display text-3xl text-fg">
            {meta.name}
            {done && <Check size={20} aria-label="Done today" className="text-accent" />}
          </h2>
          <p className="max-w-[34ch] text-sm text-fg-muted">
            {done
              ? `Done. +${done.xp || arcade.DAILY_XP} XP. Come back tomorrow for a new one.`
              : `${meta.tiers ? `${DIFFICULTY_LABEL[c.difficulty]}. ` : ''}The same challenge for everyone today. Win it for bonus XP and to keep your streak.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button variant="primary" onClick={() => onPlay(def, { difficulty: c.difficulty, seed: c.seed })}>
            {done ? 'Play again' : 'Play today’s challenge'} <ArrowRight size={15} aria-hidden />
          </Button>
          <span className="text-xs text-fg-subtle tabular-nums">
            This week: {week.title.toLowerCase()} · {wp.have}/{wp.need}
          </span>
        </div>
      </div>
      <GameArt def={def} big className="min-h-36 w-full" />
    </section>
  )
}

export { localDay }
