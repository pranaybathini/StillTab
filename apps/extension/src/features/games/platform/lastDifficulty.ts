import type { arcade } from '@stilltab/core'

/** The difficulty last picked for each game: a convenience on this device, never part of progress. */
const KEY = 'stilltab:arcade-last'

const read = (): Record<string, string> => {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as unknown
    return v && typeof v === 'object' ? (v as Record<string, string>) : {}
  } catch {
    return {}
  }
}

export const lastDifficulty = (game: string): arcade.Difficulty => {
  const v = read()[game]
  return v === 'easy' || v === 'hard' ? v : 'medium'
}

export const rememberDifficulty = (game: string, d: arcade.Difficulty) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...read(), [game]: d }))
  } catch {
    /* blocked: the default will do */
  }
}
