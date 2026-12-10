import { localDay } from '../dailyPhoto'
import { dailyStreak } from '../games/daily'
import { newlyEarned } from './achievements'
import { effectiveDifficulty, gameMeta, isBetter } from './catalog'
import {
  ARCADE_VERSION,
  DIFFICULTIES,
  isDifficulty,
  type ArcadeState,
  type DailyEntry,
  type DayActivity,
  type Difficulty,
  type GameResult,
  type GameStats,
  type RecentRun,
  type TierStats,
} from './types'
import { levelFor, xpForRun } from './xp'

export const MAX_RECENT = 30
export const MAX_ACTIVITY_DAYS = 120
export const MAX_DAILY_DAYS = 400
const MAX_GAMES = 100
const MAX_DAY_RUNS = 60

export const emptyArcade = (): ArcadeState => ({
  version: ARCADE_VERSION,
  xp: 0,
  plays: 0,
  wins: 0,
  seconds: 0,
  bestsBroken: 0,
  perfects: 0,
  fastWins: 0,
  longestStreak: 0,
  games: {},
  recent: [],
  activity: {},
  daily: {},
  achievements: {},
})

/* ---------- reading stored data (untrusted: could be old, edited or damaged) ---------- */

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v: unknown, max = 1e9): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0)
const int = (v: unknown, max = 1e9): number => Math.floor(num(v, max))
const optNum = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined)
const DAY = /^\d{4}-\d{2}-\d{2}$/
const safeId = (k: string) => k.length > 0 && k.length <= 32

const readTier = (v: unknown): TierStats | undefined => {
  if (!isObject(v)) return undefined
  return {
    plays: int(v.plays),
    wins: int(v.wins),
    best: optNum(v.best),
    totalScore: num(v.totalScore, 1e12),
    totalSeconds: int(v.totalSeconds, 1e10),
  }
}

const readGame = (v: unknown): GameStats | undefined => {
  if (!isObject(v)) return undefined
  const tiers: GameStats['tiers'] = {}
  if (isObject(v.tiers))
    for (const d of DIFFICULTIES) {
      const t = readTier(v.tiers[d])
      if (t) tiers[d] = t
    }
  return {
    plays: int(v.plays),
    wins: int(v.wins),
    seconds: int(v.seconds, 1e10),
    lastAt: num(v.lastAt, 1e15),
    highestLevel: int(v.highestLevel, 1e6),
    tiers,
  }
}

const readRecent = (v: unknown): RecentRun | undefined => {
  if (!isObject(v) || typeof v.game !== 'string' || !safeId(v.game) || !isDifficulty(v.difficulty)) return undefined
  return {
    game: v.game,
    difficulty: v.difficulty,
    outcome: v.outcome === 'win' ? 'win' : 'loss',
    score: num(v.score, 1e9),
    seconds: int(v.seconds, 86400),
    at: num(v.at, 1e15),
  }
}

const readActivity = (v: unknown): DayActivity | undefined => {
  if (!isObject(v)) return undefined
  const games = Array.isArray(v.games) ? v.games.filter((g): g is string => typeof g === 'string' && safeId(g)).slice(-MAX_DAY_RUNS) : []
  return { plays: int(v.plays, 1e5), wins: int(v.wins, 1e5), seconds: int(v.seconds, 1e6), xp: int(v.xp, 1e5), games }
}

const readDaily = (v: unknown): DailyEntry | undefined => {
  if (!isObject(v) || typeof v.game !== 'string' || !safeId(v.game)) return undefined
  return { game: v.game, difficulty: isDifficulty(v.difficulty) ? v.difficulty : 'medium', at: num(v.at, 1e15), xp: int(v.xp, 1e5) }
}

const newestDays = <T>(entries: [string, T][], keep: number): Record<string, T> =>
  Object.fromEntries(
    entries
      .filter(([k]) => DAY.test(k))
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .slice(-keep),
  )

/** Turns anything into valid state: missing or damaged parts fall back to empty, good parts are kept. */
export const sanitiseArcade = (raw: unknown): ArcadeState => {
  const base = emptyArcade()
  if (!isObject(raw)) return base
  const games: Record<string, GameStats> = {}
  if (isObject(raw.games))
    for (const [id, g] of Object.entries(raw.games).slice(0, MAX_GAMES)) {
      const read = safeId(id) ? readGame(g) : undefined
      if (read) games[id] = read
    }
  const activity: [string, DayActivity][] = []
  if (isObject(raw.activity))
    for (const [d, a] of Object.entries(raw.activity)) {
      const read = readActivity(a)
      if (read) activity.push([d, read])
    }
  const daily: [string, DailyEntry][] = []
  if (isObject(raw.daily))
    for (const [d, e] of Object.entries(raw.daily)) {
      const read = readDaily(e)
      if (read) daily.push([d, read])
    }
  const achievements: Record<string, number> = {}
  if (isObject(raw.achievements))
    for (const [id, at] of Object.entries(raw.achievements).slice(0, 100)) {
      if (safeId(id) && typeof at === 'number' && Number.isFinite(at)) achievements[id] = at
    }
  return {
    ...base,
    xp: int(raw.xp, 1e9),
    plays: int(raw.plays),
    wins: int(raw.wins),
    seconds: int(raw.seconds, 1e10),
    bestsBroken: int(raw.bestsBroken),
    perfects: int(raw.perfects),
    fastWins: int(raw.fastWins),
    longestStreak: int(raw.longestStreak, 1e5),
    games,
    recent: Array.isArray(raw.recent)
      ? raw.recent
          .map(readRecent)
          .filter((r): r is RecentRun => !!r)
          .slice(-MAX_RECENT)
      : [],
    activity: newestDays(activity, MAX_ACTIVITY_DAYS),
    daily: newestDays(daily, MAX_DAILY_DAYS),
    achievements,
  }
}

/* ---------- recording a finished run ---------- */

export type RunReport = {
  state: ArcadeState
  xpGained: number
  /** The score set a new personal best at this difficulty. */
  newBest: boolean
  previousBest?: number
  levelUp?: { from: number; to: number }
  /** Achievement ids earned by this run, once each. */
  unlocked: string[]
  /** This run completed today's daily challenge for the first time. */
  dailyCompleted: boolean
}

const cleanResult = (r: GameResult): GameResult | undefined => {
  const meta = gameMeta(r.game)
  if (!meta) return undefined
  if (!Number.isFinite(r.score) || !Number.isFinite(r.seconds)) return undefined
  return {
    ...r,
    difficulty: effectiveDifficulty(r.game, isDifficulty(r.difficulty) ? r.difficulty : 'medium'),
    score: Math.max(0, r.score),
    seconds: Math.min(86400, Math.max(0, Math.round(r.seconds))),
    level: r.level !== undefined && Number.isFinite(r.level) ? Math.max(0, Math.floor(r.level)) : undefined,
  }
}

/** The only way progress changes. Pure: returns the new state and what happened, so the screen can celebrate once. */
export const recordResult = (state: ArcadeState, input: GameResult, now: Date): RunReport => {
  const r = cleanResult(input)
  if (!r) return { state, xpGained: 0, newBest: false, unlocked: [], dailyCompleted: false }
  const meta = gameMeta(r.game)!
  const day = localDay(now)
  const at = now.getTime()
  const win = r.outcome === 'win'

  const prevGame = state.games[r.game]
  const prevTier = prevGame?.tiers[r.difficulty]
  // Moves and times only mean something when the puzzle was solved; points count however the run ended.
  const scores = meta.kind === 'points' ? r.score > 0 : win
  const previousBest = prevTier?.best
  const newBest = scores && (previousBest === undefined || isBetter(r.game, r.score, previousBest))

  const act = state.activity[day] ?? { plays: 0, wins: 0, seconds: 0, xp: 0, games: [] }
  const dailyCompleted = !!r.daily && win && !state.daily[day]
  const xpGained = xpForRun({
    seconds: r.seconds,
    win,
    difficulty: r.difficulty,
    newBest: newBest && previousBest !== undefined,
    runsToday: act.games.filter((g) => g === r.game).length,
    dayXp: act.xp,
    dailyBonus: dailyCompleted,
  })

  const tier: TierStats = {
    plays: (prevTier?.plays ?? 0) + 1,
    wins: (prevTier?.wins ?? 0) + (win ? 1 : 0),
    best: newBest ? r.score : previousBest,
    totalScore: (prevTier?.totalScore ?? 0) + r.score,
    totalSeconds: (prevTier?.totalSeconds ?? 0) + r.seconds,
  }
  const game: GameStats = {
    plays: (prevGame?.plays ?? 0) + 1,
    wins: (prevGame?.wins ?? 0) + (win ? 1 : 0),
    seconds: (prevGame?.seconds ?? 0) + r.seconds,
    lastAt: at,
    highestLevel: Math.max(prevGame?.highestLevel ?? 0, r.level ?? 0),
    tiers: { ...(prevGame?.tiers ?? {}), [r.difficulty]: tier },
  }

  const quick =
    win && meta.kind === 'time' && meta.fast !== undefined && r.difficulty !== 'easy' && r.seconds <= meta.fast && r.seconds >= MIN_QUICK
  const daily = dailyCompleted ? { ...state.daily, [day]: { game: r.game, difficulty: r.difficulty, at, xp: xpGained } } : state.daily
  const streak = dailyCompleted ? dailyStreak(Object.keys(daily), day) : 0

  const next: ArcadeState = {
    ...state,
    xp: state.xp + xpGained,
    plays: state.plays + 1,
    wins: state.wins + (win ? 1 : 0),
    seconds: state.seconds + r.seconds,
    bestsBroken: state.bestsBroken + (newBest && previousBest !== undefined ? 1 : 0),
    perfects: state.perfects + (win && r.perfect ? 1 : 0),
    fastWins: state.fastWins + (quick ? 1 : 0),
    longestStreak: Math.max(state.longestStreak, streak),
    games: { ...state.games, [r.game]: game },
    recent: [...state.recent, { game: r.game, difficulty: r.difficulty, outcome: r.outcome, score: r.score, seconds: r.seconds, at }].slice(
      -MAX_RECENT,
    ),
    activity: newestDays(
      Object.entries({
        ...state.activity,
        [day]: {
          plays: act.plays + 1,
          wins: act.wins + (win ? 1 : 0),
          seconds: act.seconds + r.seconds,
          xp: act.xp + xpGained,
          games: [...act.games, r.game].slice(-MAX_DAY_RUNS),
        },
      }),
      MAX_ACTIVITY_DAYS,
    ),
    daily: newestDays(Object.entries(daily), MAX_DAILY_DAYS),
  }
  const unlocked = newlyEarned(next)
  for (const id of unlocked) next.achievements = { ...next.achievements, [id]: at }

  const from = levelFor(state.xp).level
  const to = levelFor(next.xp).level
  return { state: next, xpGained, newBest, previousBest, ...(to > from ? { levelUp: { from, to } } : {}), unlocked, dailyCompleted }
}

const MIN_QUICK = 5 // a "win" in under 5 s is a glitch, not skill

/** Consecutive days with a daily challenge completed, ending today (or yesterday, so the run survives until you play). */
export const currentStreak = (s: ArcadeState, now: Date): number => dailyStreak(Object.keys(s.daily), localDay(now))

export const tierBest = (s: ArcadeState, game: string, d: Difficulty): number | undefined => s.games[game]?.tiers[d]?.best
/** The personal best at the hardest difficulty played: the one a game tile shows (times at different difficulties are not comparable). */
export const headlineBest = (s: ArcadeState, game: string): { difficulty: Difficulty; best: number } | undefined => {
  const t = s.games[game]?.tiers
  if (!t) return undefined
  for (const d of [...DIFFICULTIES].reverse()) {
    const best = t[d]?.best
    if (best !== undefined) return { difficulty: d, best }
  }
  return undefined
}
