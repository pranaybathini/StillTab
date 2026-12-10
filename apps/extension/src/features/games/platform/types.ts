import type { ComponentType } from 'react'
import type { arcade } from '@stilltab/core'

/** What a game says when a run ends. The shell adds the game, difficulty, daily flag and (unless given) the time. */
export type RunEnd = {
  outcome: 'win' | 'loss'
  /** Points, seconds or moves, as the game's score kind says. */
  score: number
  seconds?: number
  level?: number
  perfect?: boolean
}

/**
 * Everything a game receives. A game must: draw from `seed` (so a daily challenge is the same for everyone), do nothing
 * while `paused`, remove its own timers, frames and listeners on unmount, and call `onFinish` once per run.
 */
export type GameProps = {
  difficulty: arcade.Difficulty
  daily: boolean
  seed: number
  paused: boolean
  onFinish: (r: RunEnd) => void
}

type IconType = ComponentType<{ size?: number; strokeWidth?: number; className?: string }>

export type GameDef = {
  id: string
  icon: IconType
  /** One or two sentences: the goal and how a run ends. */
  how: string
  /** The controls, in one line. */
  keys: string
  /** Moves on its own (so it can be paused and is paused when the tab is hidden). */
  realtime: boolean
  /** What easy, medium and hard change, in plain words. */
  levels: readonly [easy: string, medium: string, hard: string]
  /** Shows a score the way a person reads it ("1:24", "37 moves"); defaults by score kind. */
  format?: (score: number) => string
  /** The game, loaded only when opened. */
  load: () => Promise<{ default: ComponentType<GameProps> }>
  /** A small real render of the board for tiles. */
  Preview?: ComponentType
}
