/** Four in a row on a 7×6 board against a computer (alpha-beta search). Cells: 0 empty, 1 or 2 a player. */
export const COLS = 7
export const ROWS = 6
export type Cell = 0 | 1 | 2
export type C4 = Cell[]

export const empty = (): C4 => Array(COLS * ROWS).fill(0)

/** Drops a disc into a column; null when the column is full. */
export const drop = (b: C4, col: number, who: 1 | 2): C4 | null => {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (!b[r * COLS + col]) {
      const next = [...b]
      next[r * COLS + col] = who
      return next
    }
  }
  return null
}

const DIRS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
] as const

/** The winner and the four winning cells, 'draw' when full, or null while play goes on. */
export const result = (b: C4): { who: 1 | 2; line: number[] } | 'draw' | null => {
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const v = b[r * COLS + c]
      if (!v) continue
      for (const [dr, dc] of DIRS) {
        const line = [0, 1, 2, 3].map((k) => [r + dr * k, c + dc * k])
        if (line.every(([rr, cc]) => rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && b[rr * COLS + cc] === v))
          return { who: v as 1 | 2, line: line.map(([rr, cc]) => rr * COLS + cc) }
      }
    }
  return b.every((v) => v) ? 'draw' : null
}

const windowScore = (cells: Cell[], me: 1 | 2): number => {
  const mine = cells.filter((v) => v === me).length
  const theirs = cells.filter((v) => v && v !== me).length
  if (mine && theirs) return 0
  if (mine === 3) return 5
  if (mine === 2) return 2
  if (theirs === 3) return -4
  return 0
}

const evaluate = (b: C4, me: 1 | 2): number => {
  let s = 0
  for (let r = 0; r < ROWS; r++) if (b[r * COLS + 3] === me) s += 3
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      for (const [dr, dc] of DIRS) {
        const cells: Cell[] = []
        for (let k = 0; k < 4; k++) {
          const rr = r + dr * k
          const cc = c + dc * k
          if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) break
          cells.push(b[rr * COLS + cc])
        }
        if (cells.length === 4) s += windowScore(cells, me)
      }
  return s
}

const ORDER = [3, 2, 4, 1, 5, 0, 6]

const search = (b: C4, depth: number, alpha: number, beta: number, turn: 1 | 2, me: 1 | 2): number => {
  const r = result(b)
  if (r === 'draw') return 0
  if (r) return r.who === me ? 1000 + depth : -1000 - depth
  if (depth === 0) return evaluate(b, me)
  const maximising = turn === me
  let best = maximising ? -Infinity : Infinity
  for (const c of ORDER) {
    const next = drop(b, c, turn)
    if (!next) continue
    const v = search(next, depth - 1, alpha, beta, turn === 1 ? 2 : 1, me)
    if (maximising) {
      best = Math.max(best, v)
      alpha = Math.max(alpha, v)
    } else {
      best = Math.min(best, v)
      beta = Math.min(beta, v)
    }
    if (alpha >= beta) break
  }
  return best
}

/** The computer's column for `me`. Deeper search is stronger (depth 2 is gentle, 6 is hard to beat). */
export const bestColumn = (b: C4, me: 1 | 2, depth: number, rand: () => number = Math.random): number => {
  const other = me === 1 ? 2 : 1
  const open = ORDER.filter((c) => drop(b, c, me))
  if (!open.length) return -1
  // A gentle player sometimes plays a random column.
  if (depth <= 2 && rand() < 0.25) return open[Math.floor(rand() * open.length)]
  let best = open[0]
  let top = -Infinity
  for (const c of open) {
    const next = drop(b, c, me) as C4
    const v = search(next, depth - 1, -Infinity, Infinity, other, me)
    if (v > top) {
      top = v
      best = c
    }
  }
  return best
}
