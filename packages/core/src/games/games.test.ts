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

import { dailyRand, mulberry32 } from './seed'
import * as su from './sudoku'
import * as wg from './wordguess'
import * as c4 from './connect4'
import * as lo from './lights'
import * as sl from './slide'

describe('seeded randomness', () => {
  it('repeats for the same day and game, and differs otherwise', () => {
    const a = dailyRand('2026-11-25', 'sudoku')
    const b = dailyRand('2026-11-25', 'sudoku')
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
    expect(dailyRand('2026-11-26', 'sudoku')()).not.toBe(dailyRand('2026-11-25', 'sudoku')())
    const r = mulberry32(1)
    expect(Array.from({ length: 50 }, r).every((v) => v >= 0 && v < 1)).toBe(true)
  })
})

describe('sudoku', () => {
  it('makes a unique, valid puzzle that is the same for the same seed', () => {
    const { puzzle, solution } = su.generate(dailyRand('2026-11-25', 'sudoku'), 'medium')
    expect(su.conflicts(solution).size).toBe(0)
    expect(solution.every((v) => v >= 1 && v <= 9)).toBe(true)
    expect(puzzle.filter((v) => !v).length).toBeGreaterThan(35)
    expect(puzzle.every((v, i) => !v || v === solution[i])).toBe(true)
    expect(su.countSolutions([...puzzle], 2)).toBe(1)
    expect(su.generate(dailyRand('2026-11-25', 'sudoku'), 'medium').puzzle).toEqual(puzzle)
    expect(su.complete(solution, solution)).toBe(true)
  })
  it('finds repeated numbers', () => {
    const g = Array(81).fill(0)
    g[0] = 5
    g[8] = 5
    g[40] = 5
    expect([...su.conflicts(g)].sort((a, b) => a - b)).toEqual([0, 8])
  })
})

describe('word guess', () => {
  it('has a clean list', () => {
    expect(wg.WORDS.every((w) => /^[a-z]{5}$/.test(w))).toBe(true)
    expect(new Set(wg.WORDS).size).toBe(wg.WORDS.length)
    expect(wg.WORDS.length).toBeGreaterThan(200)
  })
  it('marks repeated letters correctly', () => {
    expect(wg.mark('crane', 'crane')).toEqual(['hit', 'hit', 'hit', 'hit', 'hit'])
    expect(wg.mark('speed', 'abide')).toEqual(['miss', 'miss', 'near', 'miss', 'near'])
    expect(wg.mark('allee', 'apple')).toEqual(['hit', 'near', 'miss', 'miss', 'hit'])
    expect(wg.keyMarks(['crane'], 'crate').c).toBe('hit')
  })
})

describe('connect four', () => {
  it('stacks discs, finds four and blocks a threat', () => {
    let b = c4.empty()
    for (let i = 0; i < 3; i++) b = c4.drop(b, 0, 1) as c4.C4
    expect(c4.result(b)).toBeNull()
    expect((c4.result(c4.drop(b, 0, 1) as c4.C4) as { who: number }).who).toBe(1)
    // the computer (2) must block column 0
    expect(c4.bestColumn(b, 2, 4)).toBe(0)
    let full = c4.empty()
    for (let i = 0; i < 6; i++) full = c4.drop(full, 3, i % 2 ? 1 : 2) as c4.C4
    expect(c4.drop(full, 3, 1)).toBeNull()
  })
  it('takes a win when it has one', () => {
    let b = c4.empty()
    for (let i = 0; i < 3; i++) b = c4.drop(b, 2, 2) as c4.C4
    expect(c4.bestColumn(b, 2, 4)).toBe(2)
  })
})

describe('lights out and slide', () => {
  it('scrambles to a solvable board and solves by repeating presses', () => {
    const b = lo.scramble(5, seq([0.1, 0.5, 0.9, 0.3, 0.7, 0.2, 0.6, 0.8, 0.4, 0.05]))
    expect(lo.solved(b)).toBe(false)
    expect(lo.solved(lo.press(lo.press(b, 5, 12), 5, 12))).toBe(lo.solved(b))
  })
  it('slides tiles only next to the gap and starts unsolved', () => {
    const g = sl.goal(4)
    expect(sl.slideTile(g, 4, 0)).toBeNull()
    expect(sl.slideTile(g, 4, 14)?.[15]).toBe(15)
    expect(sl.isSolved(sl.shuffled(4, seq([0.3, 0.8, 0.5, 0.1, 0.6])), 4)).toBe(false)
  })
})

import { dailyStreak } from './daily'
describe('daily streak', () => {
  it('counts consecutive days and keeps yesterday’s run alive', () => {
    expect(dailyStreak(['2026-11-23', '2026-11-24', '2026-11-25'], '2026-11-25')).toBe(3)
    expect(dailyStreak(['2026-11-23', '2026-11-24'], '2026-11-25')).toBe(2)
    expect(dailyStreak(['2026-11-20', '2026-11-24'], '2026-11-25')).toBe(1)
    expect(dailyStreak(['2026-11-20'], '2026-11-25')).toBe(0)
    expect(dailyStreak(['2026-12-31', '2027-01-01'], '2027-01-01')).toBe(2)
  })
})
