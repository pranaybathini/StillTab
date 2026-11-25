/** Seeded randomness, so a "daily" puzzle is the same for everyone on the same day. */
export const mulberry32 = (seed: number): (() => number) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A stable number for a text (a day like "2026-11-25" plus a game name). */
export const hashSeed = (text: string): number => {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}

export const dailyRand = (day: string, game: string): (() => number) => mulberry32(hashSeed(`${game}:${day}`))
