/** Falling blocks on a 10 × 20 board. Pure: `rand` deals the pieces from a shuffled bag of seven. */
export type Level = 'easy' | 'medium' | 'hard'
export const COLS = 10
export const ROWS = 20
export type Matrix = number[][]
export type Piece = { t: number; m: Matrix; x: number; y: number }
export type Blocks = {
  board: number[]
  piece: Piece
  queue: number[]
  score: number
  lines: number
  level: number
  acc: number
  alive: boolean
}

/** The level a run starts at. Gravity speeds up with level. */
export const START_LEVEL = { easy: 1, medium: 3, hard: 6 } as const

const SHAPES: Record<number, Matrix> = {
  1: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  2: [
    [1, 1],
    [1, 1],
  ],
  3: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  4: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  5: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  6: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  7: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
}

const rotateMatrix = (m: Matrix, dir: 1 | -1): Matrix => {
  const n = m.length
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (dir === 1 ? m[n - 1 - c][r] : m[c][n - 1 - r])))
}

const bag = (rand: () => number): number[] => {
  const a = [1, 2, 3, 4, 5, 6, 7]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const refill = (q: number[], rand: () => number) => (q.length < 5 ? [...q, ...bag(rand)] : q)

export const collides = (board: readonly number[], p: Piece): boolean =>
  p.m.some((row, r) =>
    row.some((v, c) => v && (p.x + c < 0 || p.x + c >= COLS || p.y + r >= ROWS || (p.y + r >= 0 && board[(p.y + r) * COLS + p.x + c]))),
  )

const spawn = (t: number): Piece => {
  const m = SHAPES[t].map((r) => [...r])
  return { t, m, x: Math.floor((COLS - m.length) / 2), y: t === 1 ? -1 : 0 }
}

export const init = (level: Level, rand: () => number): Blocks => {
  const queue = refill([], rand)
  return {
    board: Array(COLS * ROWS).fill(0),
    piece: spawn(queue[0]),
    queue: queue.slice(1),
    score: 0,
    lines: 0,
    level: START_LEVEL[level],
    acc: 0,
    alive: true,
  }
}

/** Seconds a piece takes to fall one row. */
export const gravity = (level: number): number => Math.max(0.04, Math.pow(0.8 - (level - 1) * 0.007, level - 1))

export const move = (s: Blocks, dx: number): Blocks => {
  const p = { ...s.piece, x: s.piece.x + dx }
  return s.alive && !collides(s.board, p) ? { ...s, piece: p } : s
}

/** Turns the piece, nudging it a step or two sideways if it would hit the wall or the stack. */
export const rotate = (s: Blocks, dir: 1 | -1 = 1): Blocks => {
  if (!s.alive || s.piece.t === 2) return s
  const m = rotateMatrix(s.piece.m, dir)
  for (const kick of [0, -1, 1, -2, 2]) {
    const p = { ...s.piece, m, x: s.piece.x + kick }
    if (!collides(s.board, p)) return { ...s, piece: p }
  }
  return s
}

export const ghostY = (s: Blocks): number => {
  let p = s.piece
  while (!collides(s.board, { ...p, y: p.y + 1 })) p = { ...p, y: p.y + 1 }
  return p.y
}

const POINTS = [0, 100, 300, 500, 800]

const lock = (s: Blocks, rand: () => number): Blocks => {
  const board = [...s.board]
  s.piece.m.forEach((row, r) =>
    row.forEach((v, c) => v && s.piece.y + r >= 0 && (board[(s.piece.y + r) * COLS + s.piece.x + c] = s.piece.t)),
  )
  const kept: number[] = []
  let cleared = 0
  for (let r = 0; r < ROWS; r++) {
    const row = board.slice(r * COLS, (r + 1) * COLS)
    if (row.every(Boolean)) cleared++
    else kept.push(...row)
  }
  const fresh = [...Array<number>(cleared * COLS).fill(0), ...kept]
  const lines = s.lines + cleared
  const level = START_LEVEL_OF(s) + Math.floor(lines / 10)
  const queue = refill(s.queue, rand)
  const piece = spawn(queue[0])
  return {
    ...s,
    board: fresh,
    piece,
    queue: queue.slice(1),
    score: s.score + POINTS[cleared] * s.level,
    lines,
    level,
    acc: 0,
    alive: !collides(fresh, piece),
  }
}

// The starting level is whatever the level was before any lines: level - floor(lines / 10).
const START_LEVEL_OF = (s: Blocks) => s.level - Math.floor(s.lines / 10)

export const softDrop = (s: Blocks, rand: () => number): Blocks => {
  if (!s.alive) return s
  const p = { ...s.piece, y: s.piece.y + 1 }
  return collides(s.board, p) ? lock(s, rand) : { ...s, piece: p, score: s.score + 1, acc: 0 }
}

export const hardDrop = (s: Blocks, rand: () => number): Blocks => {
  if (!s.alive) return s
  const y = ghostY(s)
  return lock({ ...s, piece: { ...s.piece, y }, score: s.score + 2 * (y - s.piece.y) }, rand)
}

/** Gravity: the piece falls a row each time enough time has passed, and locks when it cannot. */
export const tick = (s: Blocks, dt: number, rand: () => number): Blocks => {
  if (!s.alive) return s
  let acc = s.acc + dt
  let cur = s
  const g = gravity(s.level)
  while (acc >= g && cur.alive) {
    acc -= g
    const p = { ...cur.piece, y: cur.piece.y + 1 }
    cur = collides(cur.board, p) ? lock(cur, rand) : { ...cur, piece: p }
  }
  return { ...cur, acc }
}
