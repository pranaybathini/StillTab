import { describe, expect, it } from 'vitest'
import { canUse, isProOnly, NEVER_GATED, PLAN_FEATURES } from './plans'

describe('plans', () => {
  it('never gates the promised free basics', () => {
    const rows = PLAN_FEATURES.flatMap((g) => g.rows)
    for (const label of NEVER_GATED) expect(rows.find((r) => r.label === label)?.free).toBe(true)
  })
  it('opens everything during early access and gates later', () => {
    expect(canUse('free', 'theme')).toBe(true)
    expect(canUse('free', 'theme', false)).toBe(false)
    expect(canUse('pro', 'theme', false)).toBe(true)
  })
  it('labels what the free plan does not include', () => {
    expect(isProOnly('theme', 'Calm')).toBe(false)
    expect(isProOnly('theme', 'Bloom')).toBe(true)
    expect(isProOnly('game', 'sudoku')).toBe(false)
    expect(isProOnly('game', 'mines')).toBe(true)
    expect(isProOnly('screens', 3)).toBe(true)
  })
})
