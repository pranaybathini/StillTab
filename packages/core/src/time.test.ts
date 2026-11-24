import { describe, expect, it } from 'vitest'
import { dayKey, formatDuration, parseMinutes } from './time'

describe('time', () => {
  it('dayKey is zero-padded and local', () => expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05'))

  it('formatDuration rounds partial seconds up', () => {
    expect(formatDuration(25 * 60_000)).toBe('25:00')
    expect(formatDuration(59_001)).toBe('01:00')
    expect(formatDuration(1)).toBe('00:01')
    expect(formatDuration(-5)).toBe('00:00')
  })

  it.each([
    ['25', 25],
    ['25:30', 25.5],
    ['1:05:00', 65],
    [' 10 ', 10],
  ])('parseMinutes(%j) = %d', (raw, mins) => expect(parseMinutes(raw)).toBe(mins))

  it.each(['', 'abc', '1:2:3:4', '-5', '1:xx'])('parseMinutes(%j) is null', (raw) => expect(parseMinutes(raw)).toBeNull())
})

import { daysUntil, isDayKey } from './time'

describe('isDayKey', () => {
  it('accepts real dates', () => {
    expect(isDayKey('2026-11-23')).toBe(true)
    expect(isDayKey('2028-02-29')).toBe(true)
  })
  it('rejects impossible or malformed ones', () => {
    for (const bad of ['2026-02-30', '2026-13-01', '2027-02-29', '2026-1-1', '26-11-23', '', 'tomorrow', null, 20261123])
      expect(isDayKey(bad)).toBe(false)
  })
})

describe('daysUntil', () => {
  it('counts calendar days', () => {
    expect(daysUntil('2026-11-23', '2026-11-23')).toBe(0)
    expect(daysUntil('2026-11-24', '2026-11-23')).toBe(1)
    expect(daysUntil('2026-12-25', '2026-11-23')).toBe(32)
  })
  it('is negative once the date has passed', () => expect(daysUntil('2026-11-20', '2026-11-23')).toBe(-3))
  it('crosses month, year and leap days correctly', () => {
    expect(daysUntil('2027-01-01', '2026-12-31')).toBe(1)
    expect(daysUntil('2028-03-01', '2028-02-28')).toBe(2)
    expect(daysUntil('2027-03-01', '2027-02-28')).toBe(1)
  })
  it('is not thrown off by daylight-saving changes', () => {
    expect(daysUntil('2026-04-01', '2026-03-25')).toBe(7) // US spring forward in between
    expect(daysUntil('2026-11-05', '2026-10-29')).toBe(7) // and fall back
  })
})
