/** Sudoku: 81 cells row-major, 0 = empty. Puzzles have exactly one solution. Pure; `rand` shuffles. */
export type Grid = number[]
export type Level = 'easy' | 'medium' | 'hard'
/** Cells removed from a full grid. Hard stops early if removing more would leave several solutions. */
export const HOLES: Record<Level, number> = { easy: 38, medium: 46, hard: 54 }

const rowOf = (i: number) => Math.floor(i / 9)
const colOf = (i: number) => i % 9
const boxOf = (i: number) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3)

const candidates = (g: Grid, i: number): number[] => {
  const used = new Set<number>()
  for (let k = 0; k < 81; k++) if (g[k] && (rowOf(k) === rowOf(i) || colOf(k) === colOf(i) || boxOf(k) === boxOf(i))) used.add(g[k])
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !used.has(d))
}

/** Counts solutions, stopping at `limit` (2 is enough to tell "unique"). Fills the most constrained cell first. */
export const countSolutions = (g: Grid, limit = 2): number => {
  let best = -1
  let bestC: number[] = []
  for (let i = 0; i < 81; i++) {
    if (g[i]) continue
    const c = candidates(g, i)
    if (best < 0 || c.length < bestC.length) {
      best = i
      bestC = c
      if (c.length <= 1) break
    }
  }
  if (best < 0) return 1
  let n = 0
  for (const d of bestC) {
    g[best] = d
    n += countSolutions(g, limit - n)
    g[best] = 0
    if (n >= limit) break
  }
  return n
}

const shuffle = <T>(a: T[], rand: () => number): T[] => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const fill = (g: Grid, rand: () => number): boolean => {
  let best = -1
  let bestC: number[] = []
  for (let i = 0; i < 81; i++) {
    if (g[i]) continue
    const c = candidates(g, i)
    if (best < 0 || c.length < bestC.length) {
      best = i
      bestC = c
    }
  }
  if (best < 0) return true
  for (const d of shuffle(bestC, rand)) {
    g[best] = d
    if (fill(g, rand)) return true
  }
  g[best] = 0
  return false
}

export const generate = (rand: () => number, level: Level): { puzzle: Grid; solution: Grid } => {
  const solution: Grid = Array(81).fill(0)
  fill(solution, rand)
  const puzzle = [...solution]
  let removed = 0
  for (const i of shuffle([...Array(81).keys()], rand)) {
    if (removed >= HOLES[level]) break
    const keep = puzzle[i]
    puzzle[i] = 0
    if (countSolutions([...puzzle], 2) === 1) removed++
    else puzzle[i] = keep
  }
  return { puzzle, solution }
}

/** Cells that repeat a number in their row, column or box. */
export const conflicts = (g: Grid): Set<number> => {
  const bad = new Set<number>()
  for (let i = 0; i < 81; i++) {
    if (!g[i]) continue
    for (let k = i + 1; k < 81; k++) {
      if (g[k] === g[i] && (rowOf(k) === rowOf(i) || colOf(k) === colOf(i) || boxOf(k) === boxOf(i))) {
        bad.add(i)
        bad.add(k)
      }
    }
  }
  return bad
}

export const complete = (g: Grid, solution: Grid): boolean => g.every((v, i) => v === solution[i])

/** How many of each digit are placed, to dim finished digits on the pad. */
export const placed = (g: Grid): number[] => {
  const n = Array(10).fill(0)
  g.forEach((v) => v && n[v]++)
  return n
}
