import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, HelpCircle, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react'
import { arcade } from '@stilltab/core'
import { Button, cn, IconButton, Segmented } from '@stilltab/ui'
import { useArcade } from '@/state/arcadeStore'
import { DIFFICULTY_LABEL, formatScore, mmss } from './format'
import { lastDifficulty, rememberDifficulty } from './lastDifficulty'
import { GameArt } from '../views/GameArt'
import { ResultCard } from './ResultCard'
import { setSound, sfx, useSound } from './sound'
import type { GameDef, RunEnd } from './types'

type Phase = 'intro' | 'play' | 'result'
export type DailyPlay = { difficulty: arcade.Difficulty; seed: number }

const LEVELS: arcade.Difficulty[] = ['easy', 'medium', 'hard']

/**
 * Everything around a game: the intro (what it is, how it works, difficulty), pause, restart, help, timing, and the
 * result with XP and achievements. A game itself only draws the board and calls `onFinish`.
 */
export function GameShell({ def, daily, onExit }: { def: GameDef; daily?: DailyPlay; onExit: () => void }) {
  const meta = arcade.gameMeta(def.id) as arcade.GameMeta
  const Game = useMemo(() => lazy(def.load), [def])
  const [phase, setPhase] = useState<Phase>('intro')
  const [difficulty, setDifficulty] = useState<arcade.Difficulty>(
    () => daily?.difficulty ?? arcade.effectiveDifficulty(def.id, lastDifficulty(def.id)),
  )
  const [run, setRun] = useState(0)
  const [seed, setSeed] = useState(() => daily?.seed ?? Math.floor(Math.random() * 2 ** 31))
  const [paused, setPaused] = useState(false)
  const sound = useSound()
  const [help, setHelp] = useState(false)
  const [report, setReport] = useState<(arcade.RunReport & { end: RunEnd; seconds: number }) | null>(null)
  const state = useArcade((s) => s.state)
  const record = useArcade((s) => s.record)
  const best = state.games[def.id]?.tiers[difficulty]?.best

  // Time played, counting only while the game is on screen and not paused.
  const elapsed = useRef(0)
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (phase !== 'play' || paused) return
    let last = performance.now()
    const t = window.setInterval(() => {
      const now = performance.now()
      if (!document.hidden) elapsed.current += (now - last) / 1000
      last = now
      setShown(Math.floor(elapsed.current))
    }, 500)
    return () => window.clearInterval(t)
  }, [phase, paused])

  // A moving game pauses itself when the tab is hidden.
  useEffect(() => {
    if (phase !== 'play' || !def.realtime) return
    const onHide = () => document.hidden && setPaused(true)
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [phase, def.realtime])

  const finished = useRef(false)
  const onFinish = useCallback(
    (end: RunEnd) => {
      if (finished.current) return
      finished.current = true
      const seconds = Math.max(0, Math.round(end.seconds ?? elapsed.current))
      const r = record({
        game: def.id,
        difficulty,
        outcome: end.outcome,
        score: end.score,
        seconds,
        level: end.level,
        perfect: end.perfect,
        daily: !!daily,
      })
      setReport({ ...r, end, seconds })
      sfx(r.newBest ? 'best' : end.outcome === 'win' ? 'win' : 'lose')
      setPaused(false)
      setPhase('result')
    },
    [def.id, difficulty, daily, record],
  )

  const start = (d = difficulty) => {
    finished.current = false
    elapsed.current = 0
    setShown(0)
    setPaused(false)
    setReport(null)
    setSeed(daily ? daily.seed : Math.floor(Math.random() * 2 ** 31))
    setDifficulty(d)
    setRun((n) => n + 1)
    setPhase('play')
    sfx('start')
    if (!daily) rememberDifficulty(def.id, d)
  }

  // Esc: close help, else pause a moving game or leave.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      if (help) setHelp(false)
      else if (phase === 'play' && def.realtime && !paused) setPaused(true)
      else if (phase === 'play' && paused) setPaused(false)
      else onExit()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [help, phase, paused, def.realtime, onExit])

  const bestText = best !== undefined ? formatScore(def, def.id, best) : '—'

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-center gap-3">
        <IconButton label="All games" onClick={onExit}>
          <ArrowLeft size={18} />
        </IconButton>
        <div className="grid min-w-0">
          <h1 className="truncate font-display text-3xl leading-tight text-fg sm:text-4xl">{meta.name}</h1>
          <p className="text-sm text-fg-muted">{daily ? `Daily challenge · ${DIFFICULTY_LABEL[difficulty]}` : meta.blurb}</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {phase === 'play' && (
            <>
              <Chip label="Time" value={mmss(shown)} />
              {meta.tiers && <Chip label="Level" value={DIFFICULTY_LABEL[difficulty]} />}
              <Chip label="Best" value={bestText} />
              {def.realtime && (
                <IconButton label={paused ? 'Resume' : 'Pause'} onClick={() => setPaused((p) => !p)}>
                  {paused ? <Play size={17} /> : <Pause size={17} />}
                </IconButton>
              )}
              <IconButton label="Restart" onClick={() => start()}>
                <RotateCcw size={17} />
              </IconButton>
            </>
          )}
          <IconButton label={sound ? 'Sound on. Turn off' : 'Sound off. Turn on'} onClick={() => setSound(!sound)}>
            {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </IconButton>
          <IconButton label={help ? 'Hide how to play' : 'How to play'} onClick={() => setHelp((h) => !h)}>
            <HelpCircle size={17} />
          </IconButton>
        </div>
      </header>

      {help && <Help def={def} />}

      {phase === 'intro' && (
        <Intro
          def={def}
          meta={meta}
          difficulty={difficulty}
          setDifficulty={setDifficulty}
          locked={!!daily}
          bestText={bestText}
          onStart={() => start()}
        />
      )}

      {phase !== 'intro' && (
        <div className="relative st-anim-fade rounded-[28px] bg-black/15 px-3 py-6 shadow-[inset_0_1px_0_rgb(255_255_255/0.05)] sm:px-6 sm:py-8">
          <Suspense fallback={<p className="py-24 text-center text-fg-muted">Loading…</p>}>
            <Game key={run} difficulty={difficulty} daily={!!daily} seed={seed} paused={paused || phase === 'result'} onFinish={onFinish} />
          </Suspense>
          {paused && phase === 'play' && (
            <div className="absolute inset-0 z-10 grid place-items-center rounded-[28px] bg-surface-strong/80 backdrop-blur-sm">
              <div className="grid justify-items-center gap-3">
                <p className="font-display text-3xl text-fg">Paused</p>
                <Button variant="primary" icon={<Play size={16} />} onClick={() => setPaused(false)}>
                  Resume
                </Button>
              </div>
            </div>
          )}
          {phase === 'result' && report && (
            <ResultCard
              def={def}
              difficulty={difficulty}
              report={report}
              daily={!!daily}
              onAgain={() => start()}
              onLevel={(d) => start(d)}
              onExit={onExit}
              onIntro={() => setPhase('intro')}
            />
          )}
        </div>
      )}
    </div>
  )
}

function Chip({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid min-w-16 justify-items-center rounded-field bg-surface-sunken px-3 py-1">
      <span className="text-[10px] tracking-wide text-fg-subtle uppercase">{label}</span>
      <span className="text-sm font-semibold text-fg tabular-nums">{value}</span>
    </div>
  )
}

function Help({ def }: { def: GameDef }) {
  return (
    <div role="region" aria-label="How to play" className="st-anim-rise grid gap-2 rounded-[20px] bg-surface-sunken/80 p-5 text-sm">
      <p className="text-fg">{def.how}</p>
      <p className="text-fg-muted">
        <span className="font-medium text-fg">Controls: </span>
        {def.keys}
      </p>
    </div>
  )
}

function Intro({
  def,
  meta,
  difficulty,
  setDifficulty,
  locked,
  bestText,
  onStart,
}: {
  def: GameDef
  meta: arcade.GameMeta
  difficulty: arcade.Difficulty
  setDifficulty: (d: arcade.Difficulty) => void
  locked: boolean
  bestText: string
  onStart: () => void
}) {
  const note = def.levels[LEVELS.indexOf(difficulty)]
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return (
    <section className="st-anim-rise grid gap-6 rounded-[28px] bg-black/15 p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] sm:p-8">
      <GameArt def={def} className="aspect-[4/3] min-h-44 w-full rounded-[22px]" big />
      <div className="grid content-between gap-6">
        <div className="grid gap-4">
          <p className="max-w-[46ch] text-base text-fg">{def.how}</p>
          <p className="text-sm text-fg-muted">
            <span className="font-medium text-fg">Controls: </span>
            {def.keys}
          </p>
          {meta.tiers ? (
            <div className="grid gap-2">
              {locked ? (
                <p className="text-sm font-medium text-fg">Today’s level: {DIFFICULTY_LABEL[difficulty]}</p>
              ) : (
                <Segmented
                  label="Difficulty"
                  value={difficulty}
                  onChange={setDifficulty}
                  options={LEVELS.map((d) => ({ value: d, label: DIFFICULTY_LABEL[d] }))}
                />
              )}
              <p className="text-sm text-fg-muted" aria-live="polite">
                {note}
              </p>
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button ref={ref} variant="primary" className="h-12 px-6" icon={<Play size={17} />} onClick={onStart}>
            Play
          </Button>
          <span className={cn('flex items-center gap-1.5 text-sm text-fg-muted', bestText === '—' && 'opacity-60')}>
            <Trophy size={15} aria-hidden /> Best {bestText}
          </span>
        </div>
      </div>
    </section>
  )
}
