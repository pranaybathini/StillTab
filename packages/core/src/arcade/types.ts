export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

export const isDifficulty = (v: unknown): v is Difficulty => typeof v === 'string' && (DIFFICULTIES as readonly string[]).includes(v)

/** What a game reports when a run ends. For score games a "win" means reaching that difficulty's par score. */
export type GameResult = {
  game: string
  difficulty: Difficulty
  outcome: 'win' | 'loss'
  /** Points, seconds or moves, depending on the game's score kind. */
  score: number
  /** How long the run lasted, in whole seconds. */
  seconds: number
  /** Highest level or stage reached, where the game has them. */
  level?: number
  /** True when played as today's daily challenge. */
  daily?: boolean
  /** A flawless run (no mistakes, no hints). */
  perfect?: boolean
}

/** Per game and difficulty. `best` is a points score, or seconds / moves for games where lower is better. */
export type TierStats = { plays: number; wins: number; best?: number; totalScore: number; totalSeconds: number }

export type GameStats = {
  plays: number
  wins: number
  seconds: number
  lastAt: number
  highestLevel: number
  tiers: Partial<Record<Difficulty, TierStats>>
}

export type RecentRun = { game: string; difficulty: Difficulty; outcome: 'win' | 'loss'; score: number; seconds: number; at: number }

export type DayActivity = { plays: number; wins: number; seconds: number; xp: number; games: string[] }

export type DailyEntry = { game: string; difficulty: Difficulty; at: number; xp: number }

export type ArcadeState = {
  version: 1
  xp: number
  plays: number
  wins: number
  seconds: number
  /** Personal bests set (a count, for the "High score breaker" achievement). */
  bestsBroken: number
  perfects: number
  /** Wins faster than the game's quick time on medium or hard. */
  fastWins: number
  longestStreak: number
  games: Record<string, GameStats>
  recent: RecentRun[]
  /** Keyed by local day "yyyy-mm-dd". */
  activity: Record<string, DayActivity>
  /** Daily challenges completed, keyed by local day. */
  daily: Record<string, DailyEntry>
  /** Achievement id to unlock time. */
  achievements: Record<string, number>
}

export const ARCADE_VERSION = 1
