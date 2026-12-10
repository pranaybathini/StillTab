/**
 * Chess: legal moves (check, castling, en passant, promotion), a small search for the computer's moves, and game-end
 * detection. Squares are 0..63 from a8 to h1: row = i >> 3 (0 is rank 8), column = i & 7. Pieces are letters, upper case
 * for white and lower case for black; '' is empty. Pure and deterministic given `rand`.
 */
export type Side = 'w' | 'b'
export type Level = 'easy' | 'medium' | 'hard'
export type Move = { from: number; to: number; promo?: 'q' | 'r' | 'b' | 'n'; ep?: boolean; castle?: boolean }
export type Chess = { b: string[]; turn: Side; castle: string; ep: number; half: number; full: number }

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

export const fromFen = (fen: string): Chess => {
  const [place, turn, castle, ep, half, full] = fen.trim().split(/\s+/)
  const b: string[] = []
  for (const ch of place.replace(/\//g, '')) {
    if (/\d/.test(ch)) for (let i = 0; i < Number(ch); i++) b.push('')
    else b.push(ch)
  }
  return {
    b,
    turn: turn === 'b' ? 'b' : 'w',
    castle: castle && castle !== '-' ? castle : '',
    ep: ep && ep !== '-' ? (8 - Number(ep[1])) * 8 + (ep.charCodeAt(0) - 97) : -1,
    half: Number(half ?? 0) || 0,
    full: Number(full ?? 1) || 1,
  }
}

export const sideOf = (p: string): Side | null => (!p ? null : p === p.toUpperCase() ? 'w' : 'b')
const other = (s: Side): Side => (s === 'w' ? 'b' : 'w')

const KNIGHT = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
]
const KING = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
]
const DIAG = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
]
const ORTHO = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]

const at = (r: number, c: number) => (r < 0 || r > 7 || c < 0 || c > 7 ? -1 : r * 8 + c)

/** Is `sq` attacked by a piece of side `by`? */
export const attacked = (b: readonly string[], sq: number, by: Side): boolean => {
  const r = sq >> 3
  const c = sq & 7
  const own = (p: string, kinds: string) => !!p && sideOf(p) === by && kinds.includes(p.toLowerCase())
  const pr = by === 'w' ? r + 1 : r - 1
  for (const dc of [-1, 1]) {
    const i = at(pr, c + dc)
    if (i >= 0 && own(b[i], 'p')) return true
  }
  for (const [dr, dc] of KNIGHT) {
    const i = at(r + dr, c + dc)
    if (i >= 0 && own(b[i], 'n')) return true
  }
  for (const [dr, dc] of KING) {
    const i = at(r + dr, c + dc)
    if (i >= 0 && own(b[i], 'k')) return true
  }
  for (const [dirs, kinds] of [
    [DIAG, 'bq'],
    [ORTHO, 'rq'],
  ] as const) {
    for (const [dr, dc] of dirs) {
      for (let k = 1; k < 8; k++) {
        const i = at(r + dr * k, c + dc * k)
        if (i < 0) break
        if (b[i]) {
          if (own(b[i], kinds)) return true
          break
        }
      }
    }
  }
  return false
}

const kingSquare = (b: readonly string[], s: Side) => b.indexOf(s === 'w' ? 'K' : 'k')
export const inCheck = (s: Chess, side: Side = s.turn): boolean => {
  const k = kingSquare(s.b, side)
  return k >= 0 && attacked(s.b, k, other(side))
}

const pseudo = (s: Chess): Move[] => {
  const out: Move[] = []
  const me = s.turn
  const add = (from: number, to: number, extra: Partial<Move> = {}) => out.push({ from, to, ...extra })
  for (let from = 0; from < 64; from++) {
    const p = s.b[from]
    if (!p || sideOf(p) !== me) continue
    const kind = p.toLowerCase()
    const r = from >> 3
    const c = from & 7
    if (kind === 'p') {
      const dir = me === 'w' ? -1 : 1
      const startRow = me === 'w' ? 6 : 1
      const lastRow = me === 'w' ? 0 : 7
      const push = (to: number, extra: Partial<Move> = {}) => {
        if (to >> 3 === lastRow) for (const promo of ['q', 'r', 'b', 'n'] as const) add(from, to, { promo })
        else add(from, to, extra)
      }
      const one = at(r + dir, c)
      if (one >= 0 && !s.b[one]) {
        push(one)
        const two = at(r + 2 * dir, c)
        if (r === startRow && !s.b[two]) add(from, two)
      }
      for (const dc of [-1, 1]) {
        const t = at(r + dir, c + dc)
        if (t < 0) continue
        if (s.b[t] && sideOf(s.b[t]) !== me) push(t)
        else if (t === s.ep) add(from, t, { ep: true })
      }
    } else if (kind === 'n' || kind === 'k') {
      for (const [dr, dc] of kind === 'n' ? KNIGHT : KING) {
        const t = at(r + dr, c + dc)
        if (t >= 0 && sideOf(s.b[t]) !== me) add(from, t)
      }
      if (kind === 'k') {
        const home = me === 'w' ? 60 : 4
        const [ks, qs] = me === 'w' ? ['K', 'Q'] : ['k', 'q']
        const foe = other(me)
        if (from === home && !attacked(s.b, home, foe)) {
          if (
            s.castle.includes(ks) &&
            !s.b[home + 1] &&
            !s.b[home + 2] &&
            s.b[home + 3] === (me === 'w' ? 'R' : 'r') &&
            !attacked(s.b, home + 1, foe) &&
            !attacked(s.b, home + 2, foe)
          )
            add(from, home + 2, { castle: true })
          if (
            s.castle.includes(qs) &&
            !s.b[home - 1] &&
            !s.b[home - 2] &&
            !s.b[home - 3] &&
            s.b[home - 4] === (me === 'w' ? 'R' : 'r') &&
            !attacked(s.b, home - 1, foe) &&
            !attacked(s.b, home - 2, foe)
          )
            add(from, home - 2, { castle: true })
        }
      }
    } else {
      const dirs = kind === 'b' ? DIAG : kind === 'r' ? ORTHO : [...DIAG, ...ORTHO]
      for (const [dr, dc] of dirs) {
        for (let k = 1; k < 8; k++) {
          const t = at(r + dr * k, c + dc * k)
          if (t < 0) break
          if (!s.b[t]) add(from, t)
          else {
            if (sideOf(s.b[t]) !== me) add(from, t)
            break
          }
        }
      }
    }
  }
  return out
}

export const make = (s: Chess, m: Move): Chess => {
  const b = [...s.b]
  const p = b[m.from]
  const captured = b[m.to]
  b[m.to] = m.promo ? (s.turn === 'w' ? m.promo.toUpperCase() : m.promo) : p
  b[m.from] = ''
  if (m.ep) b[m.to + (s.turn === 'w' ? 8 : -8)] = ''
  if (m.castle) {
    const kingside = m.to > m.from
    const rookFrom = kingside ? m.to + 1 : m.to - 2
    const rookTo = kingside ? m.to - 1 : m.to + 1
    b[rookTo] = b[rookFrom]
    b[rookFrom] = ''
  }
  let castle = s.castle
  const strip = (chars: string) => (castle = [...castle].filter((x) => !chars.includes(x)).join(''))
  if (p === 'K') strip('KQ')
  if (p === 'k') strip('kq')
  for (const [sq, ch] of [
    [63, 'K'],
    [56, 'Q'],
    [7, 'k'],
    [0, 'q'],
  ] as const)
    if (m.from === sq || m.to === sq) strip(ch)
  const double = p.toLowerCase() === 'p' && Math.abs(m.to - m.from) === 16
  return {
    b,
    turn: other(s.turn),
    castle,
    ep: double ? (m.from + m.to) / 2 : -1,
    half: p.toLowerCase() === 'p' || captured || m.ep ? 0 : s.half + 1,
    full: s.full + (s.turn === 'b' ? 1 : 0),
  }
}

export const legalMoves = (s: Chess): Move[] =>
  pseudo(s).filter((m) => {
    const n = make(s, m)
    const k = kingSquare(n.b, s.turn)
    return k >= 0 && !attacked(n.b, k, n.turn)
  })

export const startPosition = (): Chess => fromFen(START_FEN)

export type Status = 'playing' | 'checkmate' | 'stalemate' | 'fifty' | 'insufficient'
export const status = (s: Chess): Status => {
  if (!legalMoves(s).length) return inCheck(s) ? 'checkmate' : 'stalemate'
  if (s.half >= 100) return 'fifty'
  const rest = s.b.filter((p) => p && p.toLowerCase() !== 'k')
  if (!rest.length || (rest.length === 1 && 'bn'.includes(rest[0].toLowerCase()))) return 'insufficient'
  return 'playing'
}

export const perft = (s: Chess, depth: number): number => {
  if (depth === 0) return 1
  const moves = legalMoves(s)
  return depth === 1 ? moves.length : moves.reduce((n, m) => n + perft(make(s, m), depth - 1), 0)
}

/* ---------- the computer's play ---------- */

const VALUE: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }

/** Material, with a little for the centre and for pawns that have advanced. From white's point of view. */
export const evaluate = (s: Chess): number => {
  let score = 0
  for (let i = 0; i < 64; i++) {
    const p = s.b[i]
    if (!p) continue
    const k = p.toLowerCase()
    const side = sideOf(p)!
    const r = i >> 3
    const c = i & 7
    const centre = 3.5 - Math.max(Math.abs(r - 3.5), Math.abs(c - 3.5))
    let v = VALUE[k] + (k === 'n' || k === 'b' ? centre * 6 : k === 'p' ? centre * 2 + (side === 'w' ? 6 - r : r - 1) * 5 : 0)
    if (k === 'k') v -= 0
    score += side === 'w' ? v : -v
  }
  return score
}

const order = (s: Chess, moves: Move[]): Move[] =>
  [...moves].sort((a, b) => {
    const va = (s.b[a.to] ? VALUE[s.b[a.to].toLowerCase()] * 10 - VALUE[s.b[a.from].toLowerCase()] : 0) + (a.promo ? 800 : 0)
    const vb = (s.b[b.to] ? VALUE[s.b[b.to].toLowerCase()] * 10 - VALUE[s.b[b.from].toLowerCase()] : 0) + (b.promo ? 800 : 0)
    return vb - va
  })

const MATE = 100000

/** At the end of the search, keep playing out captures so a "free" piece that is really defended is not grabbed. */
const quiesce = (s: Chess, alpha: number, beta: number, left: number): number => {
  const stand = (s.turn === 'w' ? 1 : -1) * evaluate(s)
  if (left <= 0 || stand >= beta) return stand
  let best = stand
  if (best > alpha) alpha = best
  const captures = legalMoves(s).filter((m) => s.b[m.to] || m.ep || m.promo)
  for (const m of order(s, captures)) {
    const v = -quiesce(make(s, m), -beta, -alpha, left - 1)
    if (v > best) best = v
    if (best > alpha) alpha = best
    if (alpha >= beta) break
  }
  return best
}

const search = (s: Chess, depth: number, alpha: number, beta: number, ply: number): number => {
  const moves = legalMoves(s)
  if (!moves.length) return inCheck(s) ? -MATE + ply : 0
  if (depth === 0) return quiesce(s, alpha, beta, 4)
  let best = -Infinity
  for (const m of order(s, moves)) {
    const v = -search(make(s, m), depth - 1, -beta, -alpha, ply + 1)
    if (v > best) best = v
    if (best > alpha) alpha = best
    if (alpha >= beta) break
  }
  return best
}

const DEPTH: Record<Level, number> = { easy: 1, medium: 2, hard: 4 }

/** The computer's move. Easy slips often, medium sometimes, hard rarely. Returns null if there is no legal move. */
export const bestMove = (s: Chess, level: Level, rand: () => number): Move | null => {
  const moves = legalMoves(s)
  if (!moves.length) return null
  const slip = level === 'easy' ? 0.35 : level === 'medium' ? 0.1 : 0
  if (rand() < slip) return moves[Math.floor(rand() * moves.length)]
  let best: Move = moves[0]
  let bestV = -Infinity
  for (const m of order(s, moves)) {
    // A touch of noise keeps equal moves from repeating the same game every time.
    const v = -search(make(s, m), DEPTH[level] - 1, -Infinity, Infinity, 1) + rand() * 3
    if (v > bestV) {
      bestV = v
      best = m
    }
  }
  return best
}

export const squareName = (i: number) => `${'abcdefgh'[i & 7]}${8 - (i >> 3)}`

/** A short readable move ("e4", "Nf3", "O-O", "exd5"), for the move list. */
export const describe = (s: Chess, m: Move): string => {
  if (m.castle) return m.to > m.from ? 'O-O' : 'O-O-O'
  const p = s.b[m.from]
  const kind = p.toLowerCase()
  const cap = s.b[m.to] || m.ep ? 'x' : ''
  const piece = kind === 'p' ? (cap ? 'abcdefgh'[m.from & 7] : '') : p.toUpperCase()
  const n = make(s, m)
  const suffix = status(n) === 'checkmate' ? '#' : inCheck(n) ? '+' : ''
  return `${piece}${cap}${squareName(m.to)}${m.promo ? '=' + m.promo.toUpperCase() : ''}${suffix}`
}

/** A key for "the same position" (pieces, side to move, castling rights, en passant), for draws by repetition. */
export const positionKey = (s: Chess): string => `${s.b.map((p) => p || '.').join('')} ${s.turn} ${s.castle} ${s.ep}`

/** True once any position has occurred three times. */
export const threefold = (keys: readonly string[]): boolean => {
  const n = new Map<string, number>()
  for (const k of keys) {
    const c = (n.get(k) ?? 0) + 1
    if (c >= 3) return true
    n.set(k, c)
  }
  return false
}
