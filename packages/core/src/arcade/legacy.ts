import { effectiveDifficulty, gameMeta } from './catalog'
import { emptyArcade, sanitiseArcade } from './progress'
import type { ArcadeState, Difficulty, GameStats } from './types'

/**
 * Brings forward what the first game room stored: one best number per game under `stilltab:games-best`, and the days a
 * daily puzzle was finished under `stilltab:games-daily`. Never loses a best; leaves anything already in `into` alone.
 */
const OLD_BEST_KEYS: Record<string, [game: string, difficulty: Difficulty]> = {
  'sudoku-easy': ['sudoku', 'easy'],
  'sudoku-medium': ['sudoku', 'medium'],
  'sudoku-hard': ['sudoku', 'hard'],
  word: ['word', 'medium'],
  '2048': ['2048', 'medium'],
  lights: ['lights', 'medium'],
  'slide-3': ['slide', 'medium'],
  snake: ['snake', 'medium'],
  mines: ['mines', 'medium'],
  memory: ['memory', 'medium'],
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export const migrateLegacy = (best: unknown, daily: unknown, into: ArcadeState = emptyArcade()): ArcadeState => {
  const s = sanitiseArcade(into)
  const games: Record<string, GameStats> = { ...s.games }
  if (isObject(best)) {
    for (const [key, value] of Object.entries(best)) {
      const target = OLD_BEST_KEYS[key]
      if (!target || typeof value !== 'number' || !Number.isFinite(value) || value < 0) continue
      const [game, asked] = target
      if (!gameMeta(game)) continue
      const difficulty = effectiveDifficulty(game, asked)
      const g = games[game] ?? { plays: 0, wins: 0, seconds: 0, lastAt: 0, highestLevel: 0, tiers: {} }
      if (g.tiers[difficulty]?.best !== undefined) continue
      games[game] = { ...g, tiers: { ...g.tiers, [difficulty]: { plays: 0, wins: 0, best: value, totalScore: 0, totalSeconds: 0 } } }
    }
  }
  const history = { ...s.daily }
  if (isObject(daily) && isObject(daily.done)) {
    for (const [day, list] of Object.entries(daily.done)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(list) || history[day]) continue
      const game = list.find((g): g is string => typeof g === 'string' && !!gameMeta(g))
      if (game) history[day] = { game, difficulty: 'medium', at: 0, xp: 0 }
    }
  }
  return sanitiseArcade({ ...s, games, daily: history })
}
