/** 2048 on a 4×4 board (row-major, 0 = empty). Pure: randomness comes from `rand` (0 ≤ r < 1). */
export type Board = number[]
export type Dir = 'up' | 'down' | 'left' | 'right'
export const SIZE = 4

export const empty = (): Board => Array(SIZE * SIZE).fill(0)

/** Puts a 2 (90%) or 4 in a random empty cell. */
export const spawn = (b: Board, rand: () => number): Board => {
  const free = b.flatMap((v, i) => (v === 0 ? [i] : []))
  if (!free.length) return b
  const next = [...b]
  next[free[Math.floor(rand() * free.length)]] = rand() < 0.9 ? 2 : 4
  return next
}

export const start = (rand: () => number): Board => spawn(spawn(empty(), rand), rand)

/** Slides one line toward index 0, merging equal neighbours once. */
const slide = (line: number[]): { line: number[]; gained: number } => {
  const vals = line.filter((v) => v)
  const out: number[] = []
  let gained = 0
  for (let i = 0; i < vals.length; i++) {
    if (vals[i] === vals[i + 1]) {
      out.push(vals[i] * 2)
      gained += vals[i] * 2
      i++
    } else out.push(vals[i])
  }
  while (out.length < SIZE) out.push(0)
  return { line: out, gained }
}

const lineIdx = (dir: Dir, k: number): number[] =>
  Array.from({ length: SIZE }, (_, j) =>
    dir === 'left' ? k * SIZE + j : dir === 'right' ? k * SIZE + (SIZE - 1 - j) : dir === 'up' ? j * SIZE + k : (SIZE - 1 - j) * SIZE + k,
  )

export const move = (b: Board, dir: Dir): { board: Board; moved: boolean; gained: number } => {
  const next = [...b]
  let gained = 0
  for (let k = 0; k < SIZE; k++) {
    const idx = lineIdx(dir, k)
    const r = slide(idx.map((i) => b[i]))
    r.line.forEach((v, j) => (next[idx[j]] = v))
    gained += r.gained
  }
  return { board: next, moved: next.some((v, i) => v !== b[i]), gained }
}

export const canMove = (b: Board): boolean => (['up', 'down', 'left', 'right'] as const).some((d) => move(b, d).moved)
export const won = (b: Board): boolean => b.some((v) => v >= 2048)
