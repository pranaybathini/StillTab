import { describe, expect, it } from 'vitest'
import { ARCADE_KEY, createArcadeStore } from './arcadeStore'

const memory = (init: Record<string, string> = {}) => {
  const data = { ...init }
  return { data, getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) }
}
const win = { game: 'snake', difficulty: 'medium' as const, outcome: 'win' as const, score: 20, seconds: 60 }

describe('arcade store', () => {
  it('brings the first game room’s bests forward once, leaving the old keys alone', () => {
    const m = memory({
      'stilltab:games-best': JSON.stringify({ '2048': 4096 }),
      'stilltab:games-daily': JSON.stringify({ done: { '2026-12-09': ['sudoku'] }, state: {} }),
    })
    const s = createArcadeStore(m)
    expect(s.getState().state.games['2048'].tiers.medium?.best).toBe(4096)
    expect(Object.keys(s.getState().state.daily)).toEqual(['2026-12-09'])
    expect(m.data[ARCADE_KEY]).toBeTruthy()
    expect(m.data['stilltab:games-best']).toBeTruthy()
    // A later load reads the new key, not the old ones.
    m.data['stilltab:games-best'] = JSON.stringify({ '2048': 1 })
    expect(createArcadeStore(m).getState().state.games['2048'].tiers.medium?.best).toBe(4096)
  })
  it('saves each run and survives a restart', () => {
    const m = memory()
    const s = createArcadeStore(m)
    const r = s.getState().record(win, new Date('2026-12-10T12:00:00'))
    expect(r.newBest).toBe(true)
    expect(createArcadeStore(m).getState().state.plays).toBe(1)
  })
  it('copes with damaged storage and a full disk', () => {
    expect(createArcadeStore(memory({ [ARCADE_KEY]: '{oops' })).getState().state.plays).toBe(0)
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota')
      },
    }
    const s = createArcadeStore(full)
    expect(() => s.getState().record(win)).not.toThrow()
    expect(s.getState().state.plays).toBe(1)
  })
  it('works without any storage', () => {
    const s = createArcadeStore(undefined)
    s.getState().record(win)
    expect(s.getState().state.plays).toBe(1)
  })
  it('replaces state from a backup, cleaned', () => {
    const m = memory()
    const s = createArcadeStore(m)
    s.getState().replace({ xp: 50, games: 'bad' } as never)
    expect(s.getState().state.xp).toBe(50)
    expect(JSON.parse(m.data[ARCADE_KEY]).xp).toBe(50)
  })
})
