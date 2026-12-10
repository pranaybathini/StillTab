/** Rules for Echo (repeat a growing sequence), Pattern memory (recall lit squares) and Reaction (react to a signal). */
export type Level = 'easy' | 'medium' | 'hard'

export const ECHO = { easy: { pads: 4, stepMs: 700 }, medium: { pads: 4, stepMs: 480 }, hard: { pads: 6, stepMs: 340 } } as const
export const echoNext = (seq: readonly number[], level: Level, rand: () => number): number[] => [
  ...seq,
  Math.floor(rand() * ECHO[level].pads),
]
/** Gets a little quicker as the sequence grows, never below 55% of the starting pace. */
export const echoStep = (level: Level, length: number) => Math.max(ECHO[level].stepMs * 0.55, ECHO[level].stepMs - length * 12)

export const PATTERN = { easy: { lives: 3, start: 3 }, medium: { lives: 2, start: 3 }, hard: { lives: 1, start: 4 } } as const
/** Grid side and number of lit squares for a given round (1-based). */
export const patternSize = (level: Level, round: number) => Math.min(7, PATTERN[level].start + Math.floor((round - 1) / 3))
export const patternCount = (level: Level, round: number) =>
  Math.min(Math.floor(patternSize(level, round) ** 2 * 0.6), 3 + Math.floor(round * 0.9) + (level === 'hard' ? 1 : 0))
export const patternMake = (level: Level, round: number, rand: () => number): { n: number; lit: number[] } => {
  const n = patternSize(level, round)
  const all = Array.from({ length: n * n }, (_, i) => i)
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return { n, lit: all.slice(0, patternCount(level, round)).sort((a, b) => a - b) }
}

export const REACTION = {
  easy: { rounds: 5, min: 1.2, max: 3, falseStartMs: 0 },
  medium: { rounds: 5, min: 1, max: 4, falseStartMs: 200 },
  hard: { rounds: 7, min: 0.6, max: 5, falseStartMs: 400 },
} as const
export const reactionDelay = (level: Level, rand: () => number) =>
  REACTION[level].min + rand() * (REACTION[level].max - REACTION[level].min)
/** The average over the rounds, in whole milliseconds; each false start adds its penalty. */
export const reactionScore = (times: readonly number[], falseStarts: number, level: Level) =>
  Math.round((times.reduce((a, b) => a + b, 0) + falseStarts * REACTION[level].falseStartMs) / Math.max(1, times.length))
