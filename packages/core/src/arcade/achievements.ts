import { gameMeta } from './catalog'
import { levelFor } from './xp'
import type { ArcadeState } from './types'

export type Achievement = {
  id: string
  name: string
  description: string
  /** A lucide icon name; the interface maps it. */
  icon: string
  need: number
  have: (s: ArcadeState) => number
}

const gamesWhere = (s: ArcadeState, f: (id: string, g: ArcadeState['games'][string]) => boolean) =>
  Object.entries(s.games).filter(([id, g]) => f(id, g)).length

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first-game', name: 'First game', description: 'Finish any game.', icon: 'Play', need: 1, have: (s) => s.plays },
  { id: 'first-win', name: 'First win', description: 'Win a game.', icon: 'Trophy', need: 1, have: (s) => s.wins },
  { id: 'games-10', name: 'Warming up', description: 'Play 10 games.', icon: 'Gamepad2', need: 10, have: (s) => s.plays },
  { id: 'games-100', name: 'Regular', description: 'Play 100 games.', icon: 'Medal', need: 100, have: (s) => s.plays },
  {
    id: 'perfect-game',
    name: 'Perfect game',
    description: 'Win without a single mistake.',
    icon: 'Sparkles',
    need: 1,
    have: (s) => s.perfects,
  },
  {
    id: 'speed-demon',
    name: 'Speed demon',
    description: 'Win 3 timed games faster than most people manage.',
    icon: 'Zap',
    need: 3,
    have: (s) => s.fastWins,
  },
  {
    id: 'puzzle-master',
    name: 'Puzzle master',
    description: 'Win a hard puzzle in 5 different brain and logic games.',
    icon: 'Brain',
    need: 5,
    have: (s) => gamesWhere(s, (id, g) => gameMeta(id)?.category === 'logic' && (g.tiers.hard?.wins ?? 0) > 0),
  },
  {
    id: 'streak-7',
    name: 'Seven-day streak',
    description: 'Complete the daily challenge 7 days in a row.',
    icon: 'Flame',
    need: 7,
    have: (s) => s.longestStreak,
  },
  {
    id: 'multi-master',
    name: 'Master of many',
    description: 'Win in 10 different games.',
    icon: 'LayoutGrid',
    need: 10,
    have: (s) => gamesWhere(s, (_, g) => g.wins > 0),
  },
  {
    id: 'high-score-breaker',
    name: 'High score breaker',
    description: 'Beat your own personal best 10 times.',
    icon: 'TrendingUp',
    need: 10,
    have: (s) => s.bestsBroken,
  },
  {
    id: 'daily-10',
    name: 'Daily habit',
    description: 'Complete 10 daily challenges.',
    icon: 'CalendarCheck',
    need: 10,
    have: (s) => Object.keys(s.daily).length,
  },
  {
    id: 'all-rounder',
    name: 'All-rounder',
    description: 'Play a game from every category.',
    icon: 'Compass',
    need: 4,
    have: (s) =>
      new Set(
        Object.keys(s.games)
          .map((id) => gameMeta(id)?.category)
          .filter(Boolean),
      ).size,
  },
  { id: 'level-5', name: 'Level 5', description: 'Reach player level 5.', icon: 'Star', need: 5, have: (s) => levelFor(s.xp).level },
  { id: 'level-10', name: 'Level 10', description: 'Reach player level 10.', icon: 'Crown', need: 10, have: (s) => levelFor(s.xp).level },
]

export const achievementById = (id: string) => ACHIEVEMENTS.find((a) => a.id === id)

/** Achievements newly earned by `s`, given what was already unlocked. Never returns one twice. */
export const newlyEarned = (s: ArcadeState): string[] =>
  ACHIEVEMENTS.filter((a) => !s.achievements[a.id] && a.have(s) >= a.need).map((a) => a.id)

export const achievementProgress = (s: ArcadeState, a: Achievement) => ({ have: Math.min(a.have(s), a.need), need: a.need })
