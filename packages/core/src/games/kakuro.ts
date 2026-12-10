/**
 * Kakuro: fill white cells with 1-9 so each run adds up to its clue with no repeated digit in the run.
 * Grid is n × n; row 0 and column 0 are always black (they hold clues). Any filling that obeys the rules is a solution.
 */
export type Level = 'easy' | 'medium' | 'hard'
export const SIZE = { easy: 5, medium: 6, hard: 8 } as const
export type Run = { cells: number[]; sum: number; across: boolean; clueAt: number }
export type Puzzle = { n: number; white: boolean[]; runs: Run[] }

const runsOf = (white: boolean[], n: number): { cells: number[]; across: boolean }[] => {
  const out: { cells: number[]; across: boolean }[] = []
  for (const across of [true, false])
    for (let a = 0; a < n; a++) {
      let cur: number[] = []
      for (let b = 0; b <= n; b++) {
        const i = b < n ? (across ? a * n + b : b * n + a) : -1
        if (i >= 0 && white[i]) cur.push(i)
        else {
          if (cur.length >= 2) out.push({ cells: cur, across })
          cur = []
        }
      }
    }
  return out
}

const layout = (n: number, density: number, rand: () => number): boolean[] => {
  const white = Array.from({ length: n * n }, (_, i) => i % n > 0 && i >= n && rand() < density)
  // Every white cell must sit in a run of two or more both ways; remove those that do not, until stable.
  for (let changed = true; changed;) {
    changed = false
    const inRun = new Set<string>()
    for (const r of runsOf(white, n)) for (const c of r.cells) inRun.add(`${c}${r.across}`)
    for (let i = 0; i < white.length; i++)
      if (white[i] && !(inRun.has(`${i}true`) && inRun.has(`${i}false`))) {
        white[i] = false
        changed = true
      }
  }
  return white
}

const fill = (n: number, white: boolean[], rand: () => number): number[] | null => {
  const vals = Array<number>(n * n).fill(0)
  const cells = white.flatMap((w, i) => (w ? [i] : []))
  const r = runsOf(white, n)
  const peers = new Map<number, number[][]>()
  for (const run of r) for (const c of run.cells) peers.set(c, [...(peers.get(c) ?? []), run.cells])
  let nodes = 0
  const go = (k: number): boolean => {
    if (k === cells.length) return true
    if (++nodes > 20000) return false
    const c = cells[k]
    const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => rand() - 0.5)
    for (const d of digits) {
      if ((peers.get(c) ?? []).some((cs) => cs.some((o) => vals[o] === d))) continue
      vals[c] = d
      if (go(k + 1)) return true
      vals[c] = 0
    }
    return false
  }
  return go(0) ? vals : null
}

export const make = (level: Level, rand: () => number): { puzzle: Puzzle; solution: number[] } => {
  const n = SIZE[level]
  const density = level === 'easy' ? 0.9 : level === 'medium' ? 0.85 : 0.8
  for (;;) {
    const white = layout(n, density, rand)
    if (white.filter(Boolean).length < n) continue
    const solution = fill(n, white, rand)
    if (!solution) continue
    const runs: Run[] = runsOf(white, n).map((r) => ({
      ...r,
      sum: r.cells.reduce((s, c) => s + solution[c], 0),
      clueAt: r.cells[0] - (r.across ? 1 : n),
    }))
    return { puzzle: { n, white, runs }, solution }
  }
}

/** Is a run's current filling consistent (no repeats, and not over the sum)? Empty cells are ignored. */
export const runOk = (r: Run, vals: readonly number[]): boolean => {
  const got = r.cells.map((c) => vals[c]).filter(Boolean)
  const sum = got.reduce((a, b) => a + b, 0)
  if (new Set(got).size !== got.length) return false
  return got.length === r.cells.length ? sum === r.sum : sum < r.sum
}
export const conflicts = (p: Puzzle, vals: readonly number[]): Set<number> => {
  const bad = new Set<number>()
  for (const r of p.runs) if (!runOk(r, vals)) for (const c of r.cells) if (vals[c]) bad.add(c)
  return bad
}
export const solved = (p: Puzzle, vals: readonly number[]) =>
  p.white.every((w, i) => !w || vals[i] > 0) && p.runs.every((r) => runOk(r, vals))
