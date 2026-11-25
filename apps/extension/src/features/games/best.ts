/** Best scores, on this device only (a convenience: losing them loses nothing important). */
const KEY = 'stilltab:games-best'
const read = (): Record<string, number> => {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as unknown
    return v && typeof v === 'object' ? (v as Record<string, number>) : {}
  } catch {
    return {}
  }
}
export const bestScore = (game: string): number | undefined => {
  const v = read()[game]
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined
}
/** Saves `score` if it beats the best; `lowerIsBetter` for moves and times. Returns true on a new best. */
export const offerScore = (game: string, score: number, lowerIsBetter = false): boolean => {
  const prev = bestScore(game)
  if (prev !== undefined && (lowerIsBetter ? score >= prev : score <= prev)) return false
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...read(), [game]: score }))
  } catch {
    /* storage blocked: still playable */
  }
  return true
}
