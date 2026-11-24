export type QuoteMode = 'off' | 'daily' | 'every-tab'
export const QUOTE_MODES: readonly QuoteMode[] = ['off', 'daily', 'every-tab']

export interface Quote {
  text: string
  author: string
}

const DAY_MS = 86_400_000

/** Whole days since 1970-01-01 for a yyyy-mm-dd key. Date.UTC keeps it independent of the time zone and DST. */
const dayNumber = (dayKey: string): number => {
  const [y, m, d] = dayKey.split('-').map(Number)
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS)
}

/** The same quote all day; consecutive days walk the list in order, wrapping at the end. */
export const quoteIndexForDay = (count: number, dayKey: string): number => {
  if (count <= 0) return 0
  const n = dayNumber(dayKey)
  return ((n % count) + count) % count
}

/** A random index that never equals `previous` (when there is a choice). `rand` is in [0, 1). */
export const randomQuoteIndex = (count: number, previous: number | null, rand: () => number = Math.random): number => {
  if (count <= 1) return 0
  if (previous === null || previous < 0 || previous >= count) return Math.floor(rand() * count) % count
  const i = Math.floor(rand() * (count - 1)) % (count - 1)
  return i >= previous ? i + 1 : i
}
