import { describe, expect, it } from 'vitest'
import { blocks, solitaire } from './index'
import { mulberry32 } from './seed'

describe('blocks', () => {
  const rand = () => mulberry32(5)
  it('starts at a harder level on harder settings, and falls faster there', () => {
    expect(blocks.init('easy', rand()).level).toBeLessThan(blocks.init('hard', rand()).level)
    expect(blocks.gravity(6)).toBeLessThan(blocks.gravity(1))
    for (let l = 1; l < 30; l++) expect(blocks.gravity(l + 1)).toBeLessThanOrEqual(blocks.gravity(l))
  })
  it('deals all seven pieces before repeating', () => {
    const s = blocks.init('easy', rand())
    expect(new Set([s.piece.t, ...s.queue.slice(0, 6)]).size).toBe(7)
  })
  it('moves and turns within the walls', () => {
    let s = blocks.init('easy', rand())
    for (let i = 0; i < 20; i++) s = blocks.move(s, -1)
    expect(s.piece.x + Math.min(...s.piece.m.flatMap((r) => r.map((v, c) => (v ? c : 9))))).toBe(0)
    const r = blocks.rotate(s)
    expect(blocks.collides(r.board, r.piece)).toBe(false)
  })
  it('kicks a turn off the wall instead of refusing it', () => {
    let s = blocks.init('easy', rand())
    s = {
      ...s,
      piece: {
        t: 1,
        m: [
          [0, 0, 0, 0],
          [1, 1, 1, 1],
          [0, 0, 0, 0],
          [0, 0, 0, 0],
        ],
        x: 6,
        y: 5,
      },
    }
    s = blocks.rotate(s)
    expect(blocks.collides(s.board, s.piece)).toBe(false)
  })
  it('hard drop lands on the floor, scores two a row, and spawns the next piece', () => {
    const s = blocks.init('easy', rand())
    const y = blocks.ghostY(s)
    const n = blocks.hardDrop(s, rand())
    expect(n.score).toBe(2 * (y - s.piece.y))
    expect(n.board.some(Boolean)).toBe(true)
    expect(n.piece.t).not.toBeUndefined()
  })
  it('clears full lines, drops the rest, and scores by level', () => {
    const s0 = blocks.init('easy', rand())
    const board = [...s0.board]
    for (let r = 18; r < 20; r++) for (let c = 0; c < 10; c++) if (!(c >= 0 && c < 4)) board[r * 10 + c] = 1
    const piece = {
      t: 2,
      m: [
        [1, 1],
        [1, 1],
      ],
      x: 0,
      y: 17,
    }
    const piece2 = { ...piece, x: 2 }
    let s = { ...s0, board, piece, level: 1 }
    s = blocks.hardDrop(s, mulberry32(1))
    s = { ...s, piece: piece2 }
    s = blocks.hardDrop(s, mulberry32(1))
    expect(s.lines).toBe(2)
    expect(s.score).toBeGreaterThanOrEqual(300)
    expect(s.board.slice(18 * 10).every((v) => v === 0)).toBe(true)
  })
  it('ends when a new piece has no room', () => {
    const s0 = blocks.init('easy', rand())
    // Three rows full except one column, so nothing clears and the stack reaches the spawn point.
    const full = { ...s0, board: s0.board.map((_, i) => (i < 30 && i % 10 !== 0 ? 1 : 0)) }
    expect(blocks.tick(blocks.hardDrop(full, rand()), 0, rand()).alive).toBe(false)
  })
  it('levels up every ten lines', () => {
    const s0 = blocks.init('medium', rand())
    expect(blocks.tick({ ...s0, lines: 0 }, 0.001, rand()).level).toBe(3)
  })
  it('falls on its own with time', () => {
    const s0 = blocks.init('easy', rand())
    const s = blocks.tick(s0, blocks.gravity(1) * 1.01, rand())
    expect(s.piece.y).toBe(s0.piece.y + 1)
  })
})

describe('solitaire', () => {
  const deal = (l: 'easy' | 'medium' | 'hard' = 'easy', seed = 3) => solitaire.deal(l, mulberry32(seed))
  it('deals a full deck: 28 in the columns, 24 in the stock, one face up each', () => {
    const s = deal()
    expect(s.stock).toHaveLength(24)
    expect(s.tab.map((c) => c.down.length + c.up.length)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(s.tab.every((c) => c.up.length === 1)).toBe(true)
    const all = [...s.stock, ...s.tab.flatMap((c) => [...c.down, ...c.up])]
    expect(new Set(all).size).toBe(52)
  })
  it('is the same deal for the same seed, and different otherwise', () => {
    expect(deal('easy', 1)).toEqual(deal('easy', 1))
    expect(deal('easy', 1).stock).not.toEqual(deal('easy', 2).stock)
  })
  it('draws one or three by level and recycles the waste', () => {
    expect(solitaire.drawCards(deal('easy')).waste).toHaveLength(1)
    expect(solitaire.drawCards(deal('medium')).waste).toHaveLength(3)
    let s = deal('easy')
    for (let i = 0; i < 24; i++) s = solitaire.drawCards(s)
    expect(s.stock).toHaveLength(0)
    s = solitaire.drawCards(s)
    expect(s.stock).toHaveLength(24)
    expect(s.passes).toBe(1)
  })
  it('limits the trips through the stock on hard', () => {
    let s = deal('hard')
    for (let pass = 0; pass < 6; pass++) for (let i = 0; i < 12; i++) s = solitaire.drawCards(s)
    expect(s.passes).toBeLessThanOrEqual(3)
    expect(solitaire.canDraw({ ...s, stock: [], passes: 3 })).toBe(false)
  })
  it('only allows legal builds: alternate colours, one rank down, kings on empty columns', () => {
    const base = deal()
    const col = (down: number[], up: number[]) => ({ down, up })
    // 6 of hearts (rank 5, red) on 7 of spades (rank 6, black) is legal; on 7 of hearts it is not.
    const sixHearts = 13 + 5
    const sevenSpades = 6
    const sevenHearts = 13 + 6
    const s = { ...base, tab: [col([], [sevenSpades]), col([], [sevenHearts]), col([], [sixHearts]), ...base.tab.slice(3)] }
    expect(solitaire.canMove(s, { kind: 'tab', col: 2, index: 0 }, { kind: 'tab', col: 0 })).toBe(true)
    expect(solitaire.canMove(s, { kind: 'tab', col: 2, index: 0 }, { kind: 'tab', col: 1 })).toBe(false)
    const king = 12
    const empty = { ...base, tab: [col([], []), col([], [king]), ...base.tab.slice(2)] }
    expect(solitaire.canMove(empty, { kind: 'tab', col: 1, index: 0 }, { kind: 'tab', col: 0 })).toBe(true)
    expect(
      solitaire.canMove(
        { ...empty, tab: [col([], []), col([], [sixHearts]), ...base.tab.slice(2)] },
        { kind: 'tab', col: 1, index: 0 },
        { kind: 'tab', col: 0 },
      ),
    ).toBe(false)
  })
  it('moves a whole run and turns up the card beneath', () => {
    const base = deal()
    const col = (down: number[], up: number[]) => ({ down, up })
    const s = { ...base, tab: [col([40], [6]), col([], [13 + 5, 4]), ...base.tab.slice(2)] }
    const n = solitaire.move(s, { kind: 'tab', col: 1, index: 0 }, { kind: 'tab', col: 0 })
    expect(n.tab[0].up).toEqual([6, 18, 4])
    expect(n.tab[1].up).toEqual([])
    const lift = solitaire.move(
      { ...s, tab: [col([], [30]), col([40], [13]), ...base.tab.slice(2)] },
      { kind: 'tab', col: 1, index: 0 },
      { kind: 'found' },
    )
    expect(lift.found[1]).toEqual([13])
    expect(lift.tab[1].up).toEqual([40])
  })
  it('builds foundations ace first, and wins with all four complete', () => {
    const s = deal()
    const ace = 0
    expect(solitaire.fitsFoundation(s, 1)).toBe(false)
    expect(solitaire.fitsFoundation(s, ace)).toBe(true)
    expect(solitaire.won({ ...s, found: [0, 1, 2, 3].map((k) => Array.from({ length: 13 }, (_, r) => k * 13 + r)) })).toBe(true)
    expect(solitaire.won(s)).toBe(false)
  })
  it('knows when no moves remain', () => {
    const dead = {
      ...deal(),
      stock: [],
      waste: [],
      tab: Array.from({ length: 7 }, (_, i) => ({ down: [], up: [i < 4 ? i * 13 + 4 : (i - 4) * 13 + 8] })),
    }
    expect(solitaire.hasMoves(dead)).toBe(false)
    expect(solitaire.hasMoves(deal())).toBe(true)
  })
})
