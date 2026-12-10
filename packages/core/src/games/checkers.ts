/**
 * Checkers (American rules): men step diagonally forward, kings both ways, captures are compulsory and chain, and a man
 * that reaches the far row becomes a king and stops. 8×8, squares 0..63 (row = i >> 3, 0 at the top); only dark squares
 * (row + column odd) are used. 'r' is the player (moves up), 'b' the computer; capitals are kings.
 */
export type Side = 'r' | 'b'
export type Level = 'easy' | 'medium' | 'hard'
export type Board = string[]
export type Move = { from: number; to: number; captures: number[]; path: number[] }
export type Checkers = { b: Board; turn: Side; quiet: number }

export const start = (): Checkers => {
  const b: Board = Array(64).fill('')
  for (let i = 0; i < 64; i++) {
    const r = i >> 3
    if ((r + (i & 7)) % 2 === 1) b[i] = r < 3 ? 'b' : r > 4 ? 'r' : ''
  }
  return { b, turn: 'r', quiet: 0 }
}

const sideOf = (p: string): Side | null => (p ? (p.toLowerCase() as Side) : null)
const isKing = (p: string) => p === 'R' || p === 'B'
const at = (r: number, c: number) => (r < 0 || r > 7 || c < 0 || c > 7 ? -1 : r * 8 + c)
const dirsFor = (p: string): number[][] => {
  const fwd = p.toLowerCase() === 'r' ? -1 : 1
  return isKing(p)
    ? [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ]
    : [
        [fwd, -1],
        [fwd, 1],
      ]
}
const crownRow = (side: Side) => (side === 'r' ? 0 : 7)

const jumpsFrom = (b: Board, from: number, piece: string, side: Side, taken: number[], path: number[]): Move[] => {
  const out: Move[] = []
  for (const [dr, dc] of dirsFor(piece)) {
    const over = at((from >> 3) + dr, (from & 7) + dc)
    const land = at((from >> 3) + 2 * dr, (from & 7) + 2 * dc)
    if (over < 0 || land < 0 || taken.includes(over)) continue
    const target = b[over]
    if (!target || sideOf(target) === side || b[land]) continue
    const crowned = !isKing(piece) && land >> 3 === crownRow(side)
    const nextTaken = [...taken, over]
    const nextPath = [...path, land]
    // A piece that is crowned stops; otherwise it must keep jumping while it can.
    const more = crowned ? [] : jumpsFrom({ ...b, [over]: '', [from]: '' } as unknown as Board, land, piece, side, nextTaken, nextPath)
    if (more.length) out.push(...more)
    else out.push({ from: path[0], to: land, captures: nextTaken, path: nextPath })
  }
  return out
}

export const legalMoves = (s: Checkers): Move[] => {
  const jumps: Move[] = []
  const steps: Move[] = []
  for (let i = 0; i < 64; i++) {
    const p = s.b[i]
    if (!p || sideOf(p) !== s.turn) continue
    // Work on a copy with the piece lifted off, so a chain can pass over the square it left.
    const board = [...s.b]
    board[i] = ''
    jumps.push(...jumpsFrom(board, i, p, s.turn, [], [i]))
    for (const [dr, dc] of dirsFor(p)) {
      const t = at((i >> 3) + dr, (i & 7) + dc)
      if (t >= 0 && !s.b[t]) steps.push({ from: i, to: t, captures: [], path: [i, t] })
    }
  }
  return jumps.length ? jumps : steps
}

export const apply = (s: Checkers, m: Move): Checkers => {
  const b = [...s.b]
  let piece = b[m.from]
  b[m.from] = ''
  for (const c of m.captures) b[c] = ''
  if (!isKing(piece) && m.to >> 3 === crownRow(s.turn)) piece = piece.toUpperCase()
  b[m.to] = piece
  const moved = s.b[m.from]
  return { b, turn: s.turn === 'r' ? 'b' : 'r', quiet: m.captures.length || !isKing(moved) ? 0 : s.quiet + 1 }
}

export type Result = Side | 'draw' | null
/** The winner is the side that still has a move; 40 quiet king moves each is a draw. */
export const result = (s: Checkers): Result => {
  if (!legalMoves(s).length) return s.turn === 'r' ? 'b' : 'r'
  if (s.quiet >= 80) return 'draw'
  return null
}

const evaluate = (s: Checkers): number => {
  let v = 0
  for (let i = 0; i < 64; i++) {
    const p = s.b[i]
    if (!p) continue
    const r = i >> 3
    const side = sideOf(p)!
    const base = isKing(p) ? 170 : 100 + (side === 'r' ? 7 - r : r) * 4
    v += side === 'b' ? base : -base
  }
  return v
}

const DEPTH: Record<Level, number> = { easy: 1, medium: 4, hard: 6 }

const search = (s: Checkers, depth: number, alpha: number, beta: number): number => {
  const moves = legalMoves(s)
  if (!moves.length) return s.turn === 'b' ? -10000 - depth : 10000 + depth
  if (depth === 0) return evaluate(s)
  if (s.turn === 'b') {
    let best = -Infinity
    for (const m of moves) {
      best = Math.max(best, search(apply(s, m), depth - 1, alpha, beta))
      alpha = Math.max(alpha, best)
      if (alpha >= beta) break
    }
    return best
  }
  let best = Infinity
  for (const m of moves) {
    best = Math.min(best, search(apply(s, m), depth - 1, alpha, beta))
    beta = Math.min(beta, best)
    if (alpha >= beta) break
  }
  return best
}

/** The computer plays black. Easy picks a random legal move most of the time. */
export const bestMove = (s: Checkers, level: Level, rand: () => number): Move | null => {
  const moves = legalMoves(s)
  if (!moves.length) return null
  if (level === 'easy' && rand() < 0.6) return moves[Math.floor(rand() * moves.length)]
  let best = moves[0]
  let bestV = -Infinity
  for (const m of moves) {
    const v = search(apply(s, m), DEPTH[level] - 1, -Infinity, Infinity) + rand() * 2
    if (v > bestV) {
      bestV = v
      best = m
    }
  }
  return best
}

export const counts = (s: Checkers) => ({
  r: s.b.filter((p) => p.toLowerCase() === 'r').length,
  b: s.b.filter((p) => p.toLowerCase() === 'b').length,
})
