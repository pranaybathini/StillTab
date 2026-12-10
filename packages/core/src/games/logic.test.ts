import { describe, expect, it } from 'vitest'
import { kakuro, recall, nonogram } from './index'
import { mulberry32 } from './seed'

describe('nonogram', () => {
  it('clues match the hidden picture, which solves it', () => {
    for (const l of ['easy', 'medium', 'hard'] as const) {
      const { puzzle, solution } = nonogram.make(l, mulberry32(3))
      expect(puzzle.n).toBe(nonogram.SIZE[l])
      expect(nonogram.solved(puzzle, solution)).toBe(true)
      expect(
        nonogram.solved(
          puzzle,
          solution.map(() => false),
        ),
      ).toBe(false)
    }
  })
  it('reads clues', () => {
    expect(nonogram.clue([true, true, false, true])).toEqual([2, 1])
    expect(nonogram.clue([false, false])).toEqual([0])
  })
  it('is repeatable for a seed', () => {
    expect(nonogram.make('medium', mulberry32(9)).solution).toEqual(nonogram.make('medium', mulberry32(9)).solution)
  })
})

describe('kakuro', () => {
  it('builds valid puzzles whose solution passes the rules', () => {
    for (const l of ['easy', 'medium', 'hard'] as const)
      for (let seed = 1; seed <= 8; seed++) {
        const { puzzle, solution } = kakuro.make(l, mulberry32(seed))
        expect(kakuro.solved(puzzle, solution)).toBe(true)
        expect(puzzle.runs.length).toBeGreaterThan(1)
        for (const r of puzzle.runs) {
          expect(r.cells.length).toBeGreaterThanOrEqual(2)
          expect(new Set(r.cells.map((c) => solution[c])).size).toBe(r.cells.length)
          expect(puzzle.white[r.clueAt]).toBe(false)
        }
      }
  })
  it('flags repeats and overshoots, and is not solved while blank', () => {
    const { puzzle, solution } = kakuro.make('easy', mulberry32(2))
    const run = puzzle.runs[0]
    const vals = Array<number>(puzzle.n ** 2).fill(0)
    vals[run.cells[0]] = 5
    vals[run.cells[1]] = 5
    expect(kakuro.conflicts(puzzle, vals).size).toBeGreaterThan(0)
    expect(kakuro.solved(puzzle, vals)).toBe(false)
    expect(kakuro.conflicts(puzzle, solution).size).toBe(0)
  })
})

describe('echo, pattern and reaction', () => {
  it('echo grows by one and speeds up with level and length', () => {
    const s = recall.echoNext(recall.echoNext([], 'hard', mulberry32(1)), 'hard', mulberry32(2))
    expect(s).toHaveLength(2)
    expect(Math.max(...s)).toBeLessThan(6)
    expect(recall.echoStep('hard', 0)).toBeLessThan(recall.echoStep('easy', 0))
    expect(recall.echoStep('easy', 500)).toBeGreaterThanOrEqual(recall.ECHO.easy.stepMs * 0.55)
  })
  it('pattern lights more squares on bigger grids and every round is valid', () => {
    for (const l of ['easy', 'medium', 'hard'] as const)
      for (let r = 1; r <= 20; r++) {
        const { n, lit } = recall.patternMake(l, r, mulberry32(r))
        expect(new Set(lit).size).toBe(lit.length)
        expect(lit.every((i) => i >= 0 && i < n * n)).toBe(true)
        expect(lit.length).toBeLessThan(n * n)
      }
    expect(recall.patternCount('easy', 10)).toBeGreaterThan(recall.patternCount('easy', 1))
    expect(recall.PATTERN.hard.lives).toBeLessThan(recall.PATTERN.easy.lives)
  })
  it('reaction delays stay in range and false starts cost time', () => {
    for (let i = 0; i < 20; i++) {
      const d = recall.reactionDelay('medium', mulberry32(i))
      expect(d).toBeGreaterThanOrEqual(1)
      expect(d).toBeLessThanOrEqual(4)
    }
    expect(recall.reactionScore([300, 300], 0, 'hard')).toBe(300)
    expect(recall.reactionScore([300, 300], 1, 'hard')).toBe(500)
    expect(recall.reactionScore([300, 300], 3, 'easy')).toBe(300)
  })
})
