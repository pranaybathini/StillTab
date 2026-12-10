import { arcade } from '@stilltab/core'
import type { GameDef } from './types'

export const mmss = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** A score as people read it, by the game's own rule or its score kind. */
export const formatScore = (def: GameDef | undefined, id: string, v: number): string => {
  if (def?.format) return def.format(v)
  const kind = arcade.gameMeta(id)?.kind
  if (kind === 'time') return mmss(v)
  if (kind === 'moves') return `${v} move${v === 1 ? '' : 's'}`
  return Math.round(v).toLocaleString()
}

export const formatPlaytime = (seconds: number): string => {
  if (seconds < 60) return `${Math.round(seconds)}s`
  const m = Math.round(seconds / 60)
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`
}

export const DIFFICULTY_LABEL: Record<arcade.Difficulty, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }

/** A short, friendly day label: "Today", "Yesterday", or "Mon 7 Dec". */
export const dayLabel = (day: string, today: string): string => {
  if (day === today) return 'Today'
  const d = new Date(`${day}T12:00:00`)
  const t = new Date(`${today}T12:00:00`)
  if (Math.round((t.getTime() - d.getTime()) / 86400000) === 1) return 'Yesterday'
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}
