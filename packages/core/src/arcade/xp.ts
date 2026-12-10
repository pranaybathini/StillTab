import type { Difficulty } from './types'

/** Runs shorter than this earn nothing: it stops "start, quit, repeat" from farming XP. */
export const MIN_SECONDS = 15
export const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = { easy: 1, medium: 1.5, hard: 2 }
export const BASE_XP = 10
export const WIN_XP = 15
export const BEST_XP = 10
export const DAILY_XP = 25
/** After this many rewarded runs of one game in a day, further runs earn a quarter. */
export const FULL_RUNS_PER_GAME = 5
export const TIRED_FACTOR = 0.25
/** Most XP one day can add. */
export const DAILY_XP_CAP = 400
export const MAX_LEVEL = 100

/** Total XP needed to reach `level` (level 1 is 0). */
export const xpToReach = (level: number): number => Math.round(60 * Math.pow(Math.max(0, level - 1), 1.5))

export type LevelInfo = { level: number; into: number; need: number; fraction: number }

export const levelFor = (xp: number): LevelInfo => {
  const safe = Number.isFinite(xp) && xp > 0 ? xp : 0
  let level = 1
  while (level < MAX_LEVEL && safe >= xpToReach(level + 1)) level++
  const floor = xpToReach(level)
  const next = level >= MAX_LEVEL ? floor : xpToReach(level + 1)
  const need = next - floor
  const into = safe - floor
  return { level, into: need ? into : 0, need, fraction: need ? Math.min(1, into / need) : 1 }
}

export type XpInput = {
  seconds: number
  win: boolean
  difficulty: Difficulty
  newBest: boolean
  /** Rewarded runs of this game already counted today. */
  runsToday: number
  /** XP already added today. */
  dayXp: number
  /** First time today's challenge is completed. */
  dailyBonus: boolean
}

/** XP for one finished run, kept whole. Honest about what counts: a real, finished attempt. */
export const xpForRun = (i: XpInput): number => {
  const bonus = i.dailyBonus ? DAILY_XP : 0
  if (i.seconds < MIN_SECONDS) return Math.min(bonus, Math.max(0, DAILY_XP_CAP - i.dayXp))
  const core = (BASE_XP + (i.win ? WIN_XP : 0)) * DIFFICULTY_MULTIPLIER[i.difficulty]
  const tired = i.runsToday >= FULL_RUNS_PER_GAME ? TIRED_FACTOR : 1
  const raw = Math.round(core * tired) + (i.newBest ? BEST_XP : 0) + bonus
  return Math.max(0, Math.min(raw, DAILY_XP_CAP - i.dayXp))
}
