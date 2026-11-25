import { describe, expect, it } from 'vitest'
import * as g from './g2048'
import * as sn from './snake'
import * as mi from './mines'
import * as ttt from './tictactoe'
import { deck } from './memory'

const seq = (vals: number[]) => {
  let i = 0
  return () => vals[i++ % vals.length]
}

describe('2048', () => {
  it('slides and merges once per pair', () => {
    const b = [2, 2, 2, 2, 4, 0, 4, 8, 0, 0, 0, 0, 2, 0, 0, 2]
    const r = g.move(b, 'left')
    expect(r.board.slice(0, 4)).toEqual([4, 4, 0, 0])
    expect(r.board.slice(4, 8)).toEqual([8, 8, 0, 0])
    expect(r.board.slice(12)).toEqual([4, 0, 0, 0])
    expect(r.gained).toBe(4 + 4 + 8 + 4)
  })
  it('knows when no move is left', () => {
    expect(g.canMove([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2])).toBe(false)
    expect(g.move([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2], 'up').moved).toBe(false)
  })
})

describe('snake', () => {
  it('moves, wraps, grows on food and dies on itself', () => {
    let s = sn.newSnake(5, 5, seq([0]))
    s = { ...s, food: { x: 3, y: 2 } }
    s = sn.step(s, seq([0]))
    expect(s.score).toBe(1)
    expect(s.body).toHaveLength(4)
    expect(sn.turn(s, 'left')).toBe(s)
    const loop: sn.Snake = {
      ...s,
      body: [
        { x: 1, y: 1 },
        { x: 2, y: 1 },
        { x: 2, y: 2 },
        { x: 1, y: 2 },
        { x: 0, y: 2 },
      ],
      dir: 'up',
      next: 'down',
      food: { x: 4, y: 4 },
    }
    expect(sn.step(loop, seq([0])).alive).toBe(false)
  })
})

describe('minesweeper', () => {
  it('keeps the first click safe and floods empty areas', () => {
    const m = mi.reveal(mi.newMines(6, 6, 4), 0, seq([0.99, 0.5, 0.1, 0.7]))
    expect(m.lost).toBe(false)
    expect(m.cells[0].open && m.cells[0].near).toBe(0)
    expect(m.cells.filter((c) => c.open).length).toBeGreaterThan(1)
    expect(m.cells.filter((c) => c.mine)).toHaveLength(4)
  })
  it('loses on a mine and wins when every safe cell is open', () => {
    let m = mi.reveal(mi.newMines(3, 3, 1), 4, seq([0.5]))
    // 3×3 with the centre kept clear leaves no room: no mines are laid, all safe cells open.
    expect(mi.minesWon(m)).toBe(true)
    m = {
      ...mi.newMines(2, 1, 1),
      laid: true,
      cells: [
        { mine: true, open: false, flag: false, near: 0 },
        { mine: false, open: false, flag: false, near: 1 },
      ],
    }
    expect(mi.reveal(m, 0, seq([0])).lost).toBe(true)
    expect(mi.toggleFlag(m, 0).cells[0].flag).toBe(true)
  })
})

describe('tic-tac-toe', () => {
  it('wins when it can and blocks when it must', () => {
    expect(ttt.bestMove(['O', 'O', '', 'X', 'X', '', '', '', ''], 'O')).toBe(2)
    expect(ttt.bestMove(['X', 'X', '', '', 'O', '', '', '', ''], 'O')).toBe(2)
    expect(ttt.winnerOf(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'])).toBe('draw')
  })
})

describe('memory', () => {
  it('deals every symbol twice', () => {
    const d = deck(['a', 'b', 'c'], 3, seq([0.3, 0.6, 0.1]))
    expect([...d].sort()).toEqual(['a', 'a', 'b', 'b', 'c', 'c'])
  })
})
