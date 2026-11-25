import { describe, expect, it } from 'vitest'
import { GRACE_MS, isLinkCode, planFor, safeNext } from './entitlement'

const now = Date.parse('2026-11-25T00:00:00Z')
const iso = (ms: number) => new Date(ms).toISOString()

describe('planFor', () => {
  it('gives Pro for active, trialing and lifetime, and not after the period ends', () => {
    expect(planFor([{ status: 'active', current_period_end: iso(now + 1000) }], false, now)).toBe('pro')
    expect(planFor([{ status: 'trialing', current_period_end: null }], false, now)).toBe('pro')
    expect(planFor([{ status: 'active', current_period_end: iso(now - 1000) }], false, now)).toBe('free')
    expect(planFor([], true, now)).toBe('pro')
    expect(planFor([{ status: 'canceled', current_period_end: iso(now + 1e9) }], false, now)).toBe('free')
    expect(planFor([{ status: 'paused', current_period_end: iso(now + 1e9) }], false, now)).toBe('free')
  })
  it('keeps Pro for a grace period while payment is retried', () => {
    expect(planFor([{ status: 'past_due', current_period_end: iso(now - GRACE_MS / 2) }], false, now)).toBe('pro')
    expect(planFor([{ status: 'past_due', current_period_end: iso(now - GRACE_MS - 1) }], false, now)).toBe('free')
  })
})

describe('safeNext', () => {
  it('allows only paths on this site', () => {
    expect(safeNext('/account')).toBe('/account')
    expect(safeNext('/link?code=abc')).toBe('/link?code=abc')
    expect(safeNext('//evil.com')).toBe('/account')
    expect(safeNext('https://evil.com')).toBe('/account')
    expect(safeNext('/\\evil.com')).toBe('/account')
    expect(safeNext(null)).toBe('/account')
  })
})

describe('isLinkCode', () => {
  it('accepts only 43-character base64url codes', () => {
    expect(isLinkCode('a'.repeat(43))).toBe(true)
    expect(isLinkCode('a'.repeat(42))).toBe(false)
    expect(isLinkCode('a'.repeat(42) + '!')).toBe(false)
    expect(isLinkCode(undefined)).toBe(false)
  })
})
