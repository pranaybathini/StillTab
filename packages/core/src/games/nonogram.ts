/** Nonogram: fill cells so each row and column matches its run-length clues. Any grid that satisfies every clue is a solution. */
export type Level = 'easy' | 'medium' | 'hard'
export const SIZE = { easy: 5, medium: 8, hard: 10 } as const
export type Puzzle = { n: number; rows: number[][]; cols: number[][] }

export const clue = (line: readonly boolean[]): number[] => {
  const out: number[] = []
  let run = 0
  for (const v of line) {
    if (v) run++
    else if (run) {
      out.push(run)
      run = 0
    }
  }
  if (run) out.push(run)
  return out.length ? out : [0]
}

export const lines = (g: readonly boolean[], n: number) => ({
  rows: Array.from({ length: n }, (_, r) => g.slice(r * n, r * n + n)),
  cols: Array.from({ length: n }, (_, c) => Array.from({ length: n }, (_, r) => g[r * n + c])),
})

/** A picture with no empty row or column, so no line is trivially blank. */
export const make = (level: Level, rand: () => number): { puzzle: Puzzle; solution: boolean[] } => {
  const n = SIZE[level]
  for (;;) {
    const solution = Array.from({ length: n * n }, () => rand() < 0.58)
    const { rows, cols } = lines(solution, n)
    if (rows.every((l) => l.some(Boolean)) && cols.every((l) => l.some(Boolean)))
      return { puzzle: { n, rows: rows.map(clue), cols: cols.map(clue) }, solution }
  }
}

const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i])
export const lineDone = (line: readonly boolean[], c: number[]) => same(clue(line), c)

export const solved = (p: Puzzle, g: readonly boolean[]) => {
  const { rows, cols } = lines(g, p.n)
  return rows.every((l, i) => lineDone(l, p.rows[i])) && cols.every((l, i) => lineDone(l, p.cols[i]))
}
