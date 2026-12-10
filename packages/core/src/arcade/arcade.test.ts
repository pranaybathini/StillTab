import { describe, expect, it } from 'vitest'
import { createWorkspace } from '../workspace'
import {
  ACHIEVEMENTS,
  CATALOG,
  dailyChallenge,
  emptyArcade,
  headlineBest,
  levelFor,
  migrateLegacy,
  recordResult,
  sanitiseArcade,
  weeklyChallenge,
  weeklyProgress,
  weekStart,
  xpForRun,
  xpToReach,
  currentStreak,
  type ArcadeState,
  type GameResult,
} from './index'

const at = (day: string, h = 12) => new Date(`${day}T${String(h).padStart(2, '0')}:00:00`)
const run = (o: Partial<GameResult> = {}): GameResult => ({
  game: 'sudoku',
  difficulty: 'medium',
  outcome: 'win',
  score: 200,
  seconds: 200,
  ...o,
})
const play = (s: ArcadeState, r: Partial<GameResult>, when = at('2026-12-10')) => recordResult(s, run(r), when)

describe('catalog', () => {
  it('has 30 games with unique ids and sensible rules', () => {
    expect(CATALOG).toHaveLength(30)
    expect(new Set(CATALOG.map((g) => g.id)).size).toBe(30)
    for (const g of CATALOG) if (g.kind === 'points' && g.par) expect(g.par.every((p) => p > 0)).toBe(true)
  })
  it('gives every points game a par for each difficulty, and none to the rest', () => {
    for (const g of CATALOG) expect(!!g.par).toBe(g.kind === 'points' && g.tiers)
  })
})

describe('levels', () => {
  it('starts at 1 and rises along a smooth curve', () => {
    expect(xpToReach(1)).toBe(0)
    expect(levelFor(0).level).toBe(1)
    expect(levelFor(xpToReach(2) - 1).level).toBe(1)
    expect(levelFor(xpToReach(2)).level).toBe(2)
    for (let l = 2; l < 60; l++) expect(xpToReach(l + 1) - xpToReach(l)).toBeGreaterThan(xpToReach(l) - xpToReach(l - 1))
  })
  it('survives nonsense', () => {
    expect(levelFor(NaN).level).toBe(1)
    expect(levelFor(-5).level).toBe(1)
    expect(levelFor(1e12).level).toBe(100)
    expect(levelFor(1e12).fraction).toBe(1)
  })
})

describe('xp', () => {
  const base = { seconds: 120, win: true, difficulty: 'easy' as const, newBest: false, runsToday: 0, dayXp: 0, dailyBonus: false }
  it('pays more for harder wins and a first-class bonus for bests and daily', () => {
    expect(xpForRun(base)).toBe(25)
    expect(xpForRun({ ...base, difficulty: 'hard' })).toBe(50)
    expect(xpForRun({ ...base, win: false })).toBe(10)
    expect(xpForRun({ ...base, newBest: true })).toBe(35)
    expect(xpForRun({ ...base, dailyBonus: true })).toBe(50)
  })
  it('pays nothing for a run that barely started', () => {
    expect(xpForRun({ ...base, seconds: 5 })).toBe(0)
    expect(xpForRun({ ...base, seconds: 5, dailyBonus: true })).toBe(25)
  })
  it('tires after five runs of one game and caps the day', () => {
    expect(xpForRun({ ...base, runsToday: 5 })).toBe(6)
    expect(xpForRun({ ...base, dayXp: 395 })).toBe(5)
    expect(xpForRun({ ...base, dayXp: 400 })).toBe(0)
  })
})

describe('recordResult', () => {
  it('counts a run, sets a first best without a bonus, then rewards beating it', () => {
    const a = play(emptyArcade(), { score: 300 })
    expect(a.newBest).toBe(true)
    expect(a.state.games.sudoku.tiers.medium?.best).toBe(300)
    expect(a.xpGained).toBe(38) // (10+15) x 1.5, no best bonus for a first score
    const slower = play(a.state, { score: 400 })
    expect(slower.newBest).toBe(false)
    expect(slower.state.games.sudoku.tiers.medium?.best).toBe(300)
    const faster = play(slower.state, { score: 250 })
    expect(faster.newBest).toBe(true)
    expect(faster.previousBest).toBe(300)
    expect(faster.state.bestsBroken).toBe(1)
  })
  it('keeps bests apart per difficulty', () => {
    let s = play(emptyArcade(), { difficulty: 'easy', score: 100 }).state
    s = play(s, { difficulty: 'hard', score: 500 }).state
    expect(s.games.sudoku.tiers.easy?.best).toBe(100)
    expect(s.games.sudoku.tiers.hard?.best).toBe(500)
    expect(headlineBest(s, 'sudoku')).toEqual({ difficulty: 'hard', best: 500 })
  })
  it('treats points as higher-is-better, and a lost puzzle as no time at all', () => {
    const s = play(emptyArcade(), { game: 'snake', outcome: 'loss', score: 12 }).state
    expect(s.games.snake.tiers.medium?.best).toBe(12)
    expect(play(s, { game: 'snake', score: 9 }).newBest).toBe(false)
    expect(play(s, { game: 'snake', score: 20 }).newBest).toBe(true)
    const lost = play(emptyArcade(), { game: 'sudoku', outcome: 'loss', score: 50 }).state
    expect(lost.games.sudoku.tiers.medium?.best).toBeUndefined()
  })
  it('files single-setting games under medium', () => {
    const s = play(emptyArcade(), { game: 'word', difficulty: 'hard', score: 4 }).state
    expect(s.games.word.tiers.medium?.plays).toBe(1)
    expect(s.games.word.tiers.hard).toBeUndefined()
  })
  it('ignores unknown games and junk numbers without changing anything', () => {
    const s = emptyArcade()
    expect(play(s, { game: 'nope' }).state).toBe(s)
    expect(play(s, { score: NaN }).state).toBe(s)
    expect(play(s, { seconds: Infinity }).state).toBe(s)
    expect(play(s, { score: -5 }).state.games.sudoku.tiers.medium?.best).toBe(0)
  })
  it('reports level-ups once', () => {
    let s = emptyArcade()
    let ups = 0
    for (let i = 0; i < 12; i++) {
      const r = play(
        s,
        { game: ['sudoku', 'mines', 'memory', 'lights'][i % 4], difficulty: 'hard', score: 100 + i },
        at(`2026-12-${String(i + 1).padStart(2, '0')}`),
      )
      s = r.state
      if (r.levelUp) ups++
    }
    expect(levelFor(s.xp).level).toBeGreaterThan(1)
    expect(ups).toBeGreaterThan(0)
  })
  it('keeps recent runs, activity and history bounded', () => {
    let s = emptyArcade()
    for (let i = 0; i < 200; i++) {
      const d = new Date(Date.UTC(2026, 0, 1 + i, 12))
      s = recordResult(s, run({ score: 100 + i }), d).state
    }
    expect(s.recent.length).toBe(30)
    expect(Object.keys(s.activity).length).toBeLessThanOrEqual(120)
  })
})

describe('achievements', () => {
  it('unlocks each once, with the time it happened', () => {
    const first = play(emptyArcade(), {})
    expect(first.unlocked).toEqual(expect.arrayContaining(['first-game', 'first-win']))
    expect(first.state.achievements['first-win']).toBe(at('2026-12-10').getTime())
    const again = play(first.state, {}, at('2026-12-11'))
    expect(again.unlocked).not.toContain('first-win')
    expect(again.state.achievements['first-win']).toBe(at('2026-12-10').getTime())
  })
  it('awards perfect games and 10 games played', () => {
    let s = emptyArcade()
    for (let i = 0; i < 9; i++) s = play(s, { outcome: 'loss' }, at('2026-12-10', 8 + (i % 4))).state
    expect(s.achievements['games-10']).toBeUndefined()
    const r = play(s, { perfect: true })
    expect(r.unlocked).toEqual(expect.arrayContaining(['games-10', 'perfect-game']))
  })
  it('does not count a loss as perfect or a glitch-fast win as quick', () => {
    expect(play(emptyArcade(), { outcome: 'loss', perfect: true }).state.perfects).toBe(0)
    expect(play(emptyArcade(), { seconds: 2, difficulty: 'hard' }).state.fastWins).toBe(0)
    expect(play(emptyArcade(), { seconds: 100, difficulty: 'hard' }).state.fastWins).toBe(1)
    expect(play(emptyArcade(), { seconds: 100, difficulty: 'easy' }).state.fastWins).toBe(0)
  })
  it('has unique ids with a positive target', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length)
    for (const a of ACHIEVEMENTS) expect(a.need).toBeGreaterThan(0)
  })
})

describe('daily challenge', () => {
  const ids = CATALOG.map((g) => g.id)
  it('is the same every time for a given day', () => {
    const a = dailyChallenge('2026-12-10', ids)
    expect(dailyChallenge('2026-12-10', [...ids].reverse())).toEqual(a)
    expect(a?.day).toBe('2026-12-10')
  })
  it('does not repeat yesterday’s game, and varies', () => {
    const picks = new Set<string>()
    let prev = ''
    for (let i = 1; i <= 60; i++) {
      const day = `2026-${i <= 30 ? '11' : '12'}-${String(((i - 1) % 30) + 1).padStart(2, '0')}`
      const c = dailyChallenge(day, ids)!
      if (i > 1 && i !== 31) expect(c.game).not.toBe(prev)
      prev = c.game
      picks.add(c.game)
    }
    expect(picks.size).toBeGreaterThan(10)
  })
  it('handles a tiny or empty list', () => {
    expect(dailyChallenge('2026-12-10', [])).toBeUndefined()
    expect(dailyChallenge('2026-12-10', ['snake'])?.game).toBe('snake')
  })
  it('completes once a day, adds bonus XP and builds a streak', () => {
    let s = emptyArcade()
    const days = ['2026-12-08', '2026-12-09', '2026-12-10']
    for (const d of days) {
      const r = play(s, { daily: true }, at(d))
      expect(r.dailyCompleted).toBe(true)
      s = r.state
    }
    expect(currentStreak(s, at('2026-12-10'))).toBe(3)
    expect(s.longestStreak).toBe(3)
    const again = play(s, { daily: true }, at('2026-12-10', 18))
    expect(again.dailyCompleted).toBe(false)
    expect(play(emptyArcade(), { daily: true, outcome: 'loss' }).dailyCompleted).toBe(false)
  })
})

describe('weekly challenge', () => {
  it('runs Monday to Sunday and is stable', () => {
    expect(weekStart('2026-12-10')).toBe('2026-12-07') // a Thursday
    expect(weekStart('2026-12-07')).toBe('2026-12-07')
    expect(weekStart('2026-12-13')).toBe('2026-12-07')
    expect(weekStart('2026-12-14')).toBe('2026-12-14')
    expect(weeklyChallenge('2026-12-09')).toEqual(weeklyChallenge('2026-12-13'))
  })
  it('counts this week’s activity only', () => {
    const c = weeklyChallenge('2026-12-10')
    let s = emptyArcade()
    for (let i = 0; i < 12; i++)
      s = play(s, { game: ['sudoku', 'mines', 'memory', 'lights', 'slide', 'c4'][i % 6] }, at('2026-12-08', 8 + i)).state
    s = play(s, {}, at('2026-11-30')).state
    const p = weeklyProgress(c, s.activity)
    expect(p.have).toBeLessThanOrEqual(p.need)
    expect(p.have).toBeGreaterThan(0)
  })
})

describe('stored data', () => {
  it('round-trips', () => {
    const s = play(play(emptyArcade(), { daily: true }).state, { game: 'snake', score: 18 }).state
    expect(sanitiseArcade(JSON.parse(JSON.stringify(s)))).toEqual(s)
  })
  it('survives damage and keeps what is good', () => {
    for (const bad of [null, undefined, 5, 'x', [], { games: 3 }, { xp: 'lots', games: { sudoku: 7 } }]) {
      const s = sanitiseArcade(bad)
      expect(s.version).toBe(1)
      expect(s.xp).toBe(0)
    }
    const s = sanitiseArcade({
      xp: 90,
      plays: 4,
      games: { sudoku: { plays: 4, tiers: { easy: { plays: 4, best: 80 }, wild: { best: 1 } } }, '': { plays: 1 } },
      recent: [{ game: 'x' }, 7],
      daily: { 'bad-day': { game: 'sudoku' } },
    })
    expect(s.xp).toBe(90)
    expect(s.games.sudoku.tiers.easy?.best).toBe(80)
    expect(Object.keys(s.games)).toEqual(['sudoku'])
    expect(s.recent).toEqual([])
    expect(s.daily).toEqual({})
  })
  it('clamps absurd numbers', () => {
    expect(sanitiseArcade({ xp: 1e30, plays: -4 }).xp).toBe(1e9)
    expect(sanitiseArcade({ plays: -4 }).plays).toBe(0)
  })
})

describe('legacy migration', () => {
  it('moves old bests to their difficulty and keeps daily days for the streak', () => {
    const s = migrateLegacy(
      { 'sudoku-hard': 410, 'sudoku-medium': 300, word: 4, '2048': 3200, 'slide-3': 55, junk: 1, snake: 'x' },
      { done: { '2026-12-09': ['sudoku'], '2026-12-10': ['word', 'sudoku'], oops: ['x'] }, state: {} },
    )
    expect(s.games.sudoku.tiers.hard?.best).toBe(410)
    expect(s.games.sudoku.tiers.medium?.best).toBe(300)
    expect(s.games.word.tiers.medium?.best).toBe(4)
    expect(s.games['2048'].tiers.medium?.best).toBe(3200)
    expect(s.games.slide.tiers.medium?.best).toBe(55)
    expect(s.games.snake).toBeUndefined()
    expect(currentStreak(s, at('2026-12-10'))).toBe(2)
  })
  it('never overwrites progress already made, and tolerates nothing at all', () => {
    const made = play(emptyArcade(), { score: 150 }).state
    expect(migrateLegacy({ 'sudoku-medium': 90 }, undefined, made).games.sudoku.tiers.medium?.best).toBe(150)
    expect(migrateLegacy(undefined, undefined)).toEqual(emptyArcade())
    expect(migrateLegacy('x', 5)).toEqual(emptyArcade())
  })
})

describe('backup', () => {
  const ws = createWorkspace()
  it('carries game progress out and back in', async () => {
    const { buildExport, parseBackup } = await import('../index')
    const s = play(emptyArcade(), { score: 123 }).state
    const text = JSON.stringify(buildExport(ws, new Date(), undefined, s))
    const r = parseBackup(text, ws)
    expect(r.ok && r.arcade).toEqual(s)
  })
  it('leaves progress out of a backup when there is none, so the device keeps its own', async () => {
    const { buildExport, parseBackup } = await import('../index')
    const r = parseBackup(JSON.stringify(buildExport(ws, new Date(), undefined, emptyArcade())), ws)
    expect(r.ok && r.arcade).toBeUndefined()
  })
  it('cleans damaged progress and refuses a newer format politely', async () => {
    const { buildExport, parseBackup } = await import('../index')
    const base = JSON.parse(JSON.stringify(buildExport(ws)))
    const damaged = parseBackup(JSON.stringify({ ...base, arcade: { xp: 'x', games: 5 } }), ws)
    expect(damaged.ok && damaged.arcade?.xp).toBe(0)
    const newer = parseBackup(JSON.stringify({ ...base, arcade: { version: 9, xp: 5 } }), ws)
    expect(newer.ok && newer.arcade).toBeUndefined()
    expect(newer.ok && newer.preview.warnings.join(' ')).toMatch(/newer version/)
  })
})
