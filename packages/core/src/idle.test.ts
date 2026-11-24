import { afterEach, describe, expect, it, vi } from 'vitest'
import { clampIdleMinutes, createIdleTimer, driftPosition, MAX_IDLE_MINUTES } from './idle'

afterEach(() => vi.useRealTimers())

describe('createIdleTimer', () => {
  it('goes idle after the delay and wakes on the first poke', () => {
    vi.useFakeTimers()
    const on = vi.fn()
    const t = createIdleTimer(60_000, on)
    vi.advanceTimersByTime(59_999)
    expect(on).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(on).toHaveBeenLastCalledWith(true)
    t.poke()
    expect(on).toHaveBeenLastCalledWith(false)
    expect(on).toHaveBeenCalledTimes(2)
  })

  it('activity postpones idleness, and poking while active is silent', () => {
    vi.useFakeTimers()
    const on = vi.fn()
    const t = createIdleTimer(1000, on)
    vi.advanceTimersByTime(900)
    t.poke()
    vi.advanceTimersByTime(900)
    expect(on).not.toHaveBeenCalled()
    vi.advanceTimersByTime(100)
    expect(on).toHaveBeenCalledWith(true)
  })

  it('stop cancels it', () => {
    vi.useFakeTimers()
    const on = vi.fn()
    createIdleTimer(1000, on).stop()
    vi.advanceTimersByTime(5000)
    expect(on).not.toHaveBeenCalled()
  })
})

describe('clampIdleMinutes', () => {
  it('rounds and bounds', () => {
    expect(clampIdleMinutes(-3)).toBe(0)
    expect(clampIdleMinutes(2.4)).toBe(2)
    expect(clampIdleMinutes(99999)).toBe(MAX_IDLE_MINUTES)
    expect(clampIdleMinutes(NaN)).toBe(0)
  })
})

describe('driftPosition', () => {
  it('stays within 0..1 and keeps moving', () => {
    const seen = new Set<string>()
    for (let t = 0; t < 600_000; t += 5000) {
      const { fx, fy } = driftPosition(t)
      expect(fx).toBeGreaterThanOrEqual(0)
      expect(fx).toBeLessThanOrEqual(1)
      expect(fy).toBeGreaterThanOrEqual(0)
      expect(fy).toBeLessThanOrEqual(1)
      seen.add(`${fx.toFixed(2)},${fy.toFixed(2)}`)
    }
    expect(seen.size).toBeGreaterThan(50)
  })
})
