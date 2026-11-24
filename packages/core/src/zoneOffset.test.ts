import { describe, expect, it } from 'vitest'
import { formatOffset, offsetFromMinutes, offsetLabel, utcOffsetMinutes } from './zoneOffset'

const at = (iso: string) => new Date(iso)

describe('utcOffsetMinutes', () => {
  it('reads whole, half and quarter hour zones', () => {
    const d = at('2026-01-15T12:00:00Z')
    expect(utcOffsetMinutes('UTC', d)).toBe(0)
    expect(utcOffsetMinutes('Asia/Kolkata', d)).toBe(330)
    expect(utcOffsetMinutes('Asia/Kathmandu', d)).toBe(345)
    expect(utcOffsetMinutes('America/New_York', d)).toBe(-300)
  })
  it('follows daylight saving per date', () => {
    expect(utcOffsetMinutes('America/New_York', at('2026-07-15T12:00:00Z'))).toBe(-240)
    expect(utcOffsetMinutes('Europe/London', at('2026-07-15T12:00:00Z'))).toBe(60)
    expect(utcOffsetMinutes('Australia/Sydney', at('2026-01-15T12:00:00Z'))).toBe(660)
    expect(utcOffsetMinutes('Australia/Sydney', at('2026-07-15T12:00:00Z'))).toBe(600)
    expect(utcOffsetMinutes('Australia/Lord_Howe', at('2026-01-15T12:00:00Z'))).toBe(660)
  })
  it('switches exactly at the transition instant (US spring forward 2026-03-08 07:00Z)', () => {
    expect(utcOffsetMinutes('America/New_York', at('2026-03-08T06:59:59Z'))).toBe(-300)
    expect(utcOffsetMinutes('America/New_York', at('2026-03-08T07:00:00Z'))).toBe(-240)
  })
})

describe('offsetFromMinutes', () => {
  it('keeps half hours from a half-hour zone (the old label rounded these away)', () => {
    const d = at('2026-01-15T12:00:00Z')
    expect(offsetFromMinutes('Europe/London', d, 'Asia/Kolkata')).toBe(-330)
    expect(offsetFromMinutes('Asia/Tokyo', d, 'Asia/Kolkata')).toBe(210)
    expect(offsetFromMinutes('America/New_York', d, 'Asia/Kolkata')).toBe(-630)
    expect(offsetFromMinutes('Asia/Kathmandu', d, 'UTC')).toBe(345)
  })
  it('is DST-aware in the gap weeks when the US and Europe disagree', () => {
    // 2026-03-15: US already on summer time, UK not yet.
    expect(offsetFromMinutes('America/New_York', at('2026-03-15T12:00:00Z'), 'Europe/London')).toBe(-240)
    expect(offsetFromMinutes('America/New_York', at('2026-01-15T12:00:00Z'), 'Europe/London')).toBe(-300)
  })
  it('is zero for the same zone', () => expect(offsetFromMinutes('Asia/Kolkata', at('2026-05-01T00:00:00Z'), 'Asia/Kolkata')).toBe(0))
})

describe('formatOffset', () => {
  it('formats signed hours:minutes', () => {
    expect(formatOffset(330)).toBe('+5:30')
    expect(formatOffset(-270)).toBe('-4:30')
    expect(formatOffset(345)).toBe('+5:45')
    expect(formatOffset(60)).toBe('+1:00')
    expect(formatOffset(-630)).toBe('-10:30')
    expect(formatOffset(0)).toBe('same time')
  })
  it('composes', () => expect(offsetLabel('Asia/Tokyo', at('2026-01-15T12:00:00Z'), 'Asia/Kolkata')).toBe('+3:30'))
})
