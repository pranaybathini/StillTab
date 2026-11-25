import { games, localDay } from '@stilltab/core'

/** Daily puzzles done and in-progress state, on this device only. */
const KEY = 'stilltab:games-daily'
type Store = { done: Record<string, string[]>; state: Record<string, unknown> }

const read = (): Store => {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as Partial<Store>
    return { done: v.done && typeof v.done === 'object' ? v.done : {}, state: v.state && typeof v.state === 'object' ? v.state : {} }
  } catch {
    return { done: {}, state: {} }
  }
}
const write = (s: Store) => {
  // Keep only the last 60 days.
  const days = Object.keys(s.done).sort().slice(-60)
  const keep = new Set(days)
  const done = Object.fromEntries(days.map((d) => [d, s.done[d]]))
  const state = Object.fromEntries(
    Object.entries(s.state).filter(([k]) => keep.has(k.split('|')[0]) || k.split('|')[0] === localDay(new Date())),
  )
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ done, state }))
  } catch {
    /* storage blocked: still playable */
  }
}

export const today = () => localDay(new Date())
export const markDaily = (game: string, day = today()) => {
  const s = read()
  if (!s.done[day]?.includes(game)) write({ ...s, done: { ...s.done, [day]: [...(s.done[day] ?? []), game] } })
}
export const dailyDone = (game: string, day = today()): boolean => read().done[day]?.includes(game) ?? false
export const streak = (): number => games.dailyStreak(Object.keys(read().done), today())

/** Progress through today's puzzle, so closing the tab does not lose it. */
export const loadDay = <T>(game: string, day = today()): T | undefined => read().state[`${day}|${game}`] as T | undefined
export const saveDay = (game: string, value: unknown, day = today()) => {
  const s = read()
  write({ ...s, state: { ...s.state, [`${day}|${game}`]: value } })
}
