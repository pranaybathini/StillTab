import { describe, expect, it } from 'vitest'
import { addItem, elapsed, EMPTY_TRACKER, formatElapsed, MAX_TRACKED, readTracker, removeItem, resetItem, toggle } from './timeTracker'

const base = addItem(addItem(EMPTY_TRACKER, 'Writing', 'a'), 'Email', 'b')

describe('time tracker', () => {
  it('runs one item at a time and banks time on switch', () => {
    const s1 = toggle(base, 'a', 1000)
    expect(elapsed(s1, 'a', 4000)).toBe(3000)
    const s2 = toggle(s1, 'b', 5000)
    expect(s2.running?.id).toBe('b')
    expect(elapsed(s2, 'a', 9999)).toBe(4000)
  })
  it('pauses when the running item is pressed again', () => {
    const s = toggle(toggle(base, 'a', 0), 'a', 2500)
    expect(s.running).toBeNull()
    expect(elapsed(s, 'a', 99999)).toBe(2500)
  })
  it('resets and removes', () => {
    const s = resetItem(toggle(base, 'a', 0), 'a', 1000)
    expect(elapsed(s, 'a', 5000)).toBe(0)
    expect(s.running).toBeNull()
    expect(removeItem(toggle(base, 'a', 0), 'a').running).toBeNull()
  })
  it('limits and trims labels', () => {
    let s = EMPTY_TRACKER
    for (let i = 0; i < MAX_TRACKED + 3; i++) s = addItem(s, `t${i}`, String(i))
    expect(s.items).toHaveLength(MAX_TRACKED)
    expect(addItem(EMPTY_TRACKER, '   ', 'x')).toBe(EMPTY_TRACKER)
  })
  it('reads bad data safely', () => {
    expect(readTracker('nope')).toEqual(EMPTY_TRACKER)
    expect(
      readTracker({
        items: [
          { id: 'a', label: 'x', ms: -1 },
          { id: 'b', label: 'y', ms: 5 },
        ],
        running: { id: 'zz', since: 1 },
      }),
    ).toEqual({
      items: [{ id: 'b', label: 'y', ms: 5 }],
      running: null,
    })
  })
  it('formats', () => {
    expect(formatElapsed(65_000)).toBe('1:05')
    expect(formatElapsed(3_729_000)).toBe('1:02:09')
  })
})
