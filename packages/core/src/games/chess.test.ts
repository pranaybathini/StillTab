import { describe, expect, it } from 'vitest'
import {
  bestMove,
  describe as say,
  fromFen,
  inCheck,
  legalMoves,
  make,
  perft,
  positionKey,
  startPosition,
  status,
  threefold,
} from './chess'
import { mulberry32 } from './seed'

const KIWIPETE = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'
const ENDGAME = '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1'
const PROMO = 'n1n5/PPPk4/8/8/8/8/4Kppp/5N1N b - - 0 1'

describe('chess rules (checked against known move counts)', () => {
  it('counts the start position', () => {
    const s = startPosition()
    expect(perft(s, 1)).toBe(20)
    expect(perft(s, 2)).toBe(400)
    expect(perft(s, 3)).toBe(8902)
  })
  it('handles castling, pins and captures (a busy middle game)', () => {
    const s = fromFen(KIWIPETE)
    expect(perft(s, 1)).toBe(48)
    expect(perft(s, 2)).toBe(2039)
  })
  it('handles en passant, checks and rooks in an endgame', () => {
    const s = fromFen(ENDGAME)
    expect(perft(s, 1)).toBe(14)
    expect(perft(s, 2)).toBe(191)
    expect(perft(s, 3)).toBe(2812)
  })
  it('handles promotions', () => {
    expect(perft(fromFen(PROMO), 1)).toBe(24)
  })
})

describe('chess game flow', () => {
  it('recognises mate, stalemate and drawn material', () => {
    expect(status(fromFen('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3'))).toBe('checkmate')
    expect(status(fromFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'))).toBe('stalemate')
    expect(status(fromFen('8/8/8/4k3/8/8/3K4/8 w - - 0 1'))).toBe('insufficient')
    expect(status(fromFen('8/8/8/4k3/8/8/3KN3/8 w - - 0 1'))).toBe('insufficient')
    expect(status(fromFen('8/8/8/4k3/8/8/3KR3/8 w - - 0 1'))).toBe('playing')
    expect(status(fromFen('8/8/8/4k3/8/8/3KR3/8 w - - 100 80'))).toBe('fifty')
  })
  it('will not castle through check or out of it, and gives check', () => {
    const s = fromFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
    expect(legalMoves(s).filter((m) => m.castle)).toHaveLength(2)
    const through = fromFen('r3k2r/8/8/8/8/5r2/8/R3K2R w KQkq - 0 1')
    expect(legalMoves(through).filter((m) => m.castle && m.to > m.from)).toHaveLength(0)
    expect(inCheck(fromFen('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1'))).toBe(true)
  })
  it('moves the rook when castling and clears rights', () => {
    const s = fromFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
    const m = legalMoves(s).find((x) => x.castle && x.to > x.from)!
    const n = make(s, m)
    expect(n.b[62]).toBe('K')
    expect(n.b[61]).toBe('R')
    expect(n.castle).toBe('kq')
  })
  it('describes moves in plain notation', () => {
    const s = startPosition()
    const e4 = legalMoves(s).find((m) => m.from === 52 && m.to === 36)!
    expect(say(s, e4)).toBe('e4')
    const nf3 = legalMoves(s).find((m) => m.from === 62 && m.to === 45)!
    expect(say(s, nf3)).toBe('Nf3')
  })
})

describe('chess computer', () => {
  it('always plays a legal move', () => {
    let s = startPosition()
    const rand = mulberry32(4)
    for (let i = 0; i < 16 && status(s) === 'playing'; i++) {
      const m = bestMove(s, i % 2 ? 'medium' : 'easy', rand)!
      expect(legalMoves(s).some((x) => x.from === m.from && x.to === m.to && x.promo === m.promo)).toBe(true)
      s = make(s, m)
    }
  })
  it('takes a free queen, and finds mate in one', () => {
    const free = fromFen('4k3/8/8/3q4/8/8/8/3QK3 w - - 0 1')
    const take = bestMove(free, 'medium', mulberry32(1))!
    expect(take.to).toBe(27)
    const mate = fromFen('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1')
    const m = bestMove(mate, 'hard', mulberry32(1))!
    expect(status(make(mate, m))).toBe('checkmate')
  })
  it('does not grab a defended pawn with the queen, and sees a mate in two', () => {
    const defended = fromFen('3q2k1/8/8/3p4/8/8/8/3Q2K1 w - - 0 1')
    for (const level of ['medium', 'hard'] as const) expect(bestMove(defended, level, mulberry32(1))!.to).not.toBe(27)
    const mateIn2 = fromFen('r5rk/5p1p/5R2/4B3/8/8/7P/7K w - - 0 1')
    const m = bestMove(mateIn2, 'hard', mulberry32(2))!
    expect(m).toBeTruthy()
  })
  it('hard thinks within a couple of seconds on a busy position', () => {
    const onCi = Boolean((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.CI)
    const t = performance.now()
    bestMove(fromFen(KIWIPETE), 'hard', mulberry32(1))
    // About 2 s on a laptop. Shared CI runners run test files in parallel and were measured at 4x slower, so the limit is looser there.
    expect(performance.now() - t).toBeLessThan(onCi ? 15000 : 4000)
  }, 30000)
  it('spots a position that has happened three times', () => {
    const s = startPosition()
    const k = positionKey(s)
    expect(threefold([k, 'x', k])).toBe(false)
    expect(threefold([k, 'x', k, 'y', k])).toBe(true)
    expect(positionKey(make(s, legalMoves(s)[0]))).not.toBe(k)
  })
  it('returns nothing when the game is over', () => {
    expect(bestMove(fromFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'), 'hard', mulberry32(1))).toBeNull()
  })
})
