import { useEffect, useState } from 'react'
import { ArrowUp, CalendarCheck, Sparkles, Trophy } from 'lucide-react'
import { arcade } from '@stilltab/core'
import { Button } from '@stilltab/ui'
import { achievementIcon } from '../views/icons'
import { DIFFICULTY_LABEL, formatScore, formatPlaytime } from './format'
import type { GameDef, RunEnd } from './types'

type Report = arcade.RunReport & { end: RunEnd; seconds: number }

/** The end of a run: the score, whether it is a best, XP and level, and anything unlocked. Shown once per run. */
export function ResultCard({
  def,
  difficulty,
  report,
  daily,
  onAgain,
  onLevel,
  onExit,
  onIntro,
}: {
  def: GameDef
  difficulty: arcade.Difficulty
  report: Report
  daily: boolean
  onAgain: () => void
  onLevel: (d: arcade.Difficulty) => void
  onExit: () => void
  onIntro: () => void
}) {
  const meta = arcade.gameMeta(def.id) as arcade.GameMeta
  const win = report.end.outcome === 'win'
  const before = arcade.levelFor(report.state.xp - report.xpGained)
  const after = arcade.levelFor(report.state.xp)
  // The bar starts where it was and moves to where it is: motion that means something, and a transition the global
  // reduced-motion rule already flattens.
  const [fill, setFill] = useState(before.level === after.level ? before.fraction : 0)
  useEffect(() => {
    const t = window.setTimeout(() => setFill(after.fraction), 80)
    return () => window.clearTimeout(t)
  }, [after.fraction])

  const order: arcade.Difficulty[] = ['easy', 'medium', 'hard']
  const i = order.indexOf(difficulty)
  const step = meta.tiers && !daily ? (win ? order[i + 1] : order[i - 1]) : undefined
  const headline =
    daily && report.dailyCompleted
      ? 'Daily challenge done'
      : win
        ? meta.kind === 'points'
          ? 'Par reached'
          : 'Solved'
        : meta.kind === 'points'
          ? 'Game over'
          : 'Not this time'

  return (
    <div
      role="dialog"
      aria-label="Result"
      className="st-anim-fade absolute inset-0 z-10 grid place-items-center rounded-[28px] bg-surface-strong/85 p-4 backdrop-blur-md"
    >
      <div className="grid w-full max-w-md gap-5 rounded-[24px] bg-surface p-6 shadow-float">
        <div className="grid gap-1 text-center">
          <p className="text-sm text-fg-muted">
            {meta.name}
            {meta.tiers ? ` · ${DIFFICULTY_LABEL[difficulty]}` : ''}
          </p>
          <h2 className="font-display text-3xl text-fg">{headline}</h2>
          <p className="text-4xl font-semibold text-fg tabular-nums">{formatScore(def, def.id, report.end.score)}</p>
          <p className="text-sm text-fg-subtle">{formatPlaytime(report.seconds)} played</p>
          {report.newBest && report.previousBest !== undefined && (
            <p className="mx-auto mt-1 flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-sm font-medium text-accent">
              <Trophy size={14} aria-hidden /> New personal best
            </p>
          )}
          {report.newBest && report.previousBest === undefined && <p className="text-sm text-accent">First score on the board</p>}
        </div>

        <div className="grid gap-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-fg">{report.xpGained > 0 ? `+${report.xpGained} XP` : 'No XP this run'}</span>
            <span className="text-fg-muted">Level {after.level}</span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-surface-sunken"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(after.fraction * 100)}
            aria-label="Level progress"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-700 ease-calm"
              style={{ width: `${Math.round(fill * 100)}%` }}
            />
          </div>
          {report.xpGained === 0 && report.seconds < arcade.MIN_SECONDS && (
            <p className="text-xs text-fg-subtle">Runs under {arcade.MIN_SECONDS} seconds do not earn XP.</p>
          )}
          {report.levelUp && (
            <p className="flex items-center gap-1.5 text-sm font-medium text-accent">
              <ArrowUp size={14} aria-hidden /> Level {report.levelUp.to}
            </p>
          )}
          {report.dailyCompleted && (
            <p className="flex items-center gap-1.5 text-sm text-fg-muted">
              <CalendarCheck size={14} aria-hidden /> Daily challenge bonus included
            </p>
          )}
        </div>

        {report.unlocked.length > 0 && (
          <ul className="grid gap-2" aria-label="Achievements unlocked">
            {report.unlocked.map((id) => {
              const a = arcade.ACHIEVEMENTS.find((x) => x.id === id)
              if (!a) return null
              const Icon = achievementIcon(a.icon)
              return (
                <li key={id} className="flex items-center gap-3 rounded-field bg-accent/10 px-3 py-2">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent/20 text-accent">
                    <Icon size={16} />
                  </span>
                  <span className="grid">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-fg">
                      <Sparkles size={12} aria-hidden className="text-accent" /> {a.name}
                    </span>
                    <span className="text-xs text-fg-muted">{a.description}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        )}

        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="primary" onClick={onAgain} autoFocus>
            Play again
          </Button>
          {step && <Button onClick={() => onLevel(step)}>Try {DIFFICULTY_LABEL[step]}</Button>}
          {meta.tiers && !daily && (
            <Button variant="ghost" onClick={onIntro}>
              Change level
            </Button>
          )}
          <Button variant="ghost" onClick={onExit}>
            All games
          </Button>
        </div>
      </div>
    </div>
  )
}
