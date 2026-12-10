import { hashSeed } from '../games/seed'
import type { Difficulty } from './types'
import type { DayActivity } from './types'

export type DailyChallenge = { day: string; game: string; difficulty: Difficulty; seed: number }

const shiftDay = (day: string, by: number): string => {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + by)
  return d.toISOString().slice(0, 10)
}

const pickIndex = (day: string, n: number) => hashSeed(`daily:${day}`) % n

/**
 * Today's challenge: a pure function of the date and the games available, so it is the same after a restart and for
 * everyone. It never repeats yesterday's game when there is a choice.
 */
export const dailyChallenge = (day: string, available: readonly string[]): DailyChallenge | undefined => {
  if (!available.length) return undefined
  const ids = [...available].sort()
  let i = pickIndex(day, ids.length)
  if (ids.length > 1 && i === pickIndex(shiftDay(day, -1), ids.length)) i = (i + 1) % ids.length
  const game = ids[i]
  const roll = hashSeed(`difficulty:${day}:${game}`) % 10
  const difficulty: Difficulty = roll < 3 ? 'easy' : roll < 8 ? 'medium' : 'hard'
  return { day, game, difficulty, seed: hashSeed(`challenge:${day}:${game}`) }
}

/* ---------- weekly ---------- */

/** The Monday on or before `day`, as "yyyy-mm-dd". Weeks run Monday to Sunday. */
export const weekStart = (day: string): string => {
  const d = new Date(`${day}T00:00:00Z`)
  return shiftDay(day, -((d.getUTCDay() + 6) % 7))
}

export type WeeklyKind = 'wins' | 'variety' | 'xp'
export type WeeklyChallenge = { week: string; kind: WeeklyKind; target: number; title: string }

const WEEKLY: { kind: WeeklyKind; target: number; title: string }[] = [
  { kind: 'wins', target: 5, title: 'Win 5 games' },
  { kind: 'variety', target: 4, title: 'Play 4 different games' },
  { kind: 'xp', target: 200, title: 'Earn 200 XP' },
  { kind: 'wins', target: 8, title: 'Win 8 games' },
  { kind: 'variety', target: 6, title: 'Play 6 different games' },
]

export const weeklyChallenge = (day: string): WeeklyChallenge => {
  const week = weekStart(day)
  return { week, ...WEEKLY[hashSeed(`weekly:${week}`) % WEEKLY.length] }
}

/** Progress this week, from the activity log. */
export const weeklyProgress = (
  c: WeeklyChallenge,
  activity: Record<string, DayActivity>,
): { have: number; need: number; done: boolean } => {
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(c.week, i))
    .map((d) => activity[d])
    .filter((a): a is DayActivity => !!a)
  const have =
    c.kind === 'wins'
      ? days.reduce((n, a) => n + a.wins, 0)
      : c.kind === 'xp'
        ? days.reduce((n, a) => n + a.xp, 0)
        : new Set(days.flatMap((a) => a.games)).size
  return { have: Math.min(have, c.target), need: c.target, done: have >= c.target }
}
