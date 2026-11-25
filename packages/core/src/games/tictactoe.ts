/** Tic-tac-toe against a computer that never loses (minimax). Board cells: 'X', 'O' or ''. */
export type Mark = 'X' | 'O'
export type TBoard = ('' | Mark)[]

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export const winnerOf = (b: TBoard): Mark | 'draw' | null => {
  for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a] as Mark
  return b.every((v) => v) ? 'draw' : null
}

const score = (b: TBoard, me: Mark, turn: Mark, depth: number): number => {
  const w = winnerOf(b)
  if (w === me) return 10 - depth
  if (w === 'draw') return 0
  if (w) return depth - 10
  const scores = b.flatMap((v, i) =>
    v ? [] : [score(b.map((x, k) => (k === i ? turn : x)) as TBoard, me, turn === 'X' ? 'O' : 'X', depth + 1)],
  )
  return turn === me ? Math.max(...scores) : Math.min(...scores)
}

/** The computer's move for `me`; with `easy`, a random free cell a third of the time. */
export const bestMove = (b: TBoard, me: Mark, rand: () => number = Math.random, easy = false): number => {
  const free = b.flatMap((v, i) => (v ? [] : [i]))
  if (!free.length) return -1
  if (easy && rand() < 0.34) return free[Math.floor(rand() * free.length)]
  let best = free[0]
  let top = -Infinity
  for (const i of free) {
    const s = score(b.map((x, k) => (k === i ? me : x)) as TBoard, me, me === 'X' ? 'O' : 'X', 1)
    if (s > top) {
      top = s
      best = i
    }
  }
  return best
}
