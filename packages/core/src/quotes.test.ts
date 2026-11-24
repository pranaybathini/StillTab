import { describe, expect, it } from 'vitest'
import { QUOTES } from './quoteData'
import { quoteIndexForDay, randomQuoteIndex } from './quotes'

describe('quote data', () => {
  it('has about a hundred quotes', () => {
    expect(QUOTES.length).toBeGreaterThanOrEqual(90)
  })
  it('every quote has text and an author, within the length limit', () => {
    for (const q of QUOTES) {
      expect(q.text.trim().length).toBeGreaterThan(0)
      expect(q.author.trim().length).toBeGreaterThan(0)
      expect(q.text.length).toBeLessThanOrEqual(110)
    }
  })
  it('has no duplicate texts', () => {
    expect(new Set(QUOTES.map((q) => q.text)).size).toBe(QUOTES.length)
  })
})

describe('quoteIndexForDay', () => {
  it('is the same for the same day', () => {
    expect(quoteIndexForDay(100, '2026-11-24')).toBe(quoteIndexForDay(100, '2026-11-24'))
  })
  it('advances by one each day and wraps around', () => {
    const n = 7
    const first = quoteIndexForDay(n, '2026-01-01')
    const seen = Array.from({ length: n }, (_, i) => quoteIndexForDay(n, `2026-01-${String(i + 1).padStart(2, '0')}`))
    expect(new Set(seen).size).toBe(n)
    expect(quoteIndexForDay(n, '2026-01-08')).toBe(first)
  })
  it('stays in range, including before 1970 and for empty lists', () => {
    expect(quoteIndexForDay(5, '1969-12-31')).toBeGreaterThanOrEqual(0)
    expect(quoteIndexForDay(5, '1969-12-31')).toBeLessThan(5)
    expect(quoteIndexForDay(0, '2026-01-01')).toBe(0)
  })
})

describe('randomQuoteIndex', () => {
  it('never repeats the previous index, at either end of the random range', () => {
    for (const prev of [0, 3, 9]) {
      for (const r of [0, 0.31, 0.5, 0.999999]) {
        const i = randomQuoteIndex(10, prev, () => r)
        expect(i).not.toBe(prev)
        expect(i).toBeGreaterThanOrEqual(0)
        expect(i).toBeLessThan(10)
      }
    }
  })
  it('can reach every other index (wraps past the previous one)', () => {
    const seen = new Set(Array.from({ length: 100 }, (_, k) => randomQuoteIndex(5, 2, () => k / 100)))
    expect([...seen].sort()).toEqual([0, 1, 3, 4])
  })
  it('handles no previous, a single quote, and a stale previous index', () => {
    expect(randomQuoteIndex(10, null, () => 0.5)).toBe(5)
    expect(randomQuoteIndex(1, 0)).toBe(0)
    expect(randomQuoteIndex(4, 99, () => 0.99)).toBe(3)
  })
})
