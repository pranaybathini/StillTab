import { describe, expect, it } from 'vitest'
import { apply, bestMove, counts, legalMoves, result, start, type Checkers } from './checkers'
import { mulberry32 } from './seed'

const board = (pieces: Record<number, string>, turn: 'r' | 'b' = 'r'): Checkers => {
  const b = Array<string>(64).fill('')
  for (const [i, p] of Object.entries(pieces)) b[Number(i)] = p
  return { b, turn, quiet: 0 }
}
const sq = (r: number, c: number) => r * 8 + c

describe('checkers', () => {
  it('starts with twelve each and seven opening moves for the player', () => {
    const s = start()
    expect(counts(s)).toEqual({ r: 12, b: 12 })
    expect(legalMoves(s)).toHaveLength(7)
  })
  it('keeps pieces on dark squares only', () => {
    const s = start()
    s.b.forEach((p, i) => p && expect(((i >> 3) + (i & 7)) % 2).toBe(1))
  })
  it('forces a capture when one exists', () => {
    const s = board({ [sq(5, 2)]: 'r', [sq(4, 3)]: 'b', [sq(7, 0)]: 'r' })
    const m = legalMoves(s)
    expect(m).toHaveLength(1)
    expect(m[0]).toMatchObject({ from: sq(5, 2), to: sq(3, 4), captures: [sq(4, 3)] })
  })
  it('chains jumps into one move', () => {
    const s = board({ [sq(6, 1)]: 'r', [sq(5, 2)]: 'b', [sq(3, 4)]: 'b' })
    const m = legalMoves(s)
    expect(m).toHaveLength(1)
    expect(m[0].captures).toHaveLength(2)
    expect(m[0].to).toBe(sq(2, 5))
    const after = apply(s, m[0])
    expect(counts(after).b).toBe(0)
    expect(result(after)).toBe('r')
  })
  it('crowns on the far row and stops jumping there', () => {
    const s = board({ [sq(1, 2)]: 'r', [sq(7, 0)]: 'b' })
    const m = legalMoves(s).find((x) => x.to === sq(0, 1))!
    expect(apply(s, m).b[sq(0, 1)]).toBe('R')
    const jump = board({ [sq(2, 3)]: 'r', [sq(1, 2)]: 'b', [sq(1, 4)]: 'b', [sq(0, 3)]: '' })
    const j = legalMoves(jump).filter((x) => x.captures.length)
    expect(j.every((x) => x.captures.length === 1)).toBe(true)
  })
  it('lets a king move backwards but not a man', () => {
    const man = board({ [sq(4, 3)]: 'r' })
    expect(legalMoves(man).every((m) => m.to >> 3 < 4)).toBe(true)
    const king = board({ [sq(4, 3)]: 'R' })
    expect(legalMoves(king).some((m) => m.to >> 3 > 4)).toBe(true)
  })
  it('loses when it has no move, and draws after long quiet play', () => {
    expect(result(board({ [sq(0, 1)]: 'r' }, 'b'))).toBe('r')
    expect({ ...board({ [sq(7, 0)]: 'R', [sq(0, 7)]: 'B' }), quiet: 80 }).toBeTruthy()
    expect(result({ ...board({ [sq(7, 0)]: 'R', [sq(0, 7)]: 'B' }), quiet: 80 })).toBe('draw')
  })
  it('the computer takes a free piece and always plays legally', () => {
    const s = board({ [sq(2, 3)]: 'b', [sq(3, 4)]: 'r', [sq(7, 6)]: 'r' }, 'b')
    const m = bestMove(s, 'medium', mulberry32(1))!
    expect(m.captures).toEqual([sq(3, 4)])
    let g = start()
    const rand = mulberry32(8)
    for (let i = 0; i < 40 && !result(g); i++) {
      const mv = (g.turn === 'b' ? bestMove(g, 'medium', rand) : legalMoves(g)[Math.floor(rand() * legalMoves(g).length)])!
      expect(legalMoves(g).some((x) => x.from === mv.from && x.to === mv.to)).toBe(true)
      g = apply(g, mv)
    }
  })
})
