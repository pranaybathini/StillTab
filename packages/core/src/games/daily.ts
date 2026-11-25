/** Daily puzzles: consecutive days with at least one daily finished. Days are local "yyyy-mm-dd". */
const shift = (day: string, by: number): string => {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + by)
  return d.toISOString().slice(0, 10)
}

/** The run of days ending today (or yesterday, so the streak survives until you play today). */
export const dailyStreak = (doneDays: readonly string[], today: string): number => {
  const set = new Set(doneDays)
  let day = set.has(today) ? today : shift(today, -1)
  let n = 0
  while (set.has(day)) {
    n++
    day = shift(day, -1)
  }
  return n
}
