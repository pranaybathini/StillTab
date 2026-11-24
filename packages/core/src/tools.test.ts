import { describe, expect, it } from 'vitest'
import { convertUnit, formatNumber, makePassword } from './tools'

describe('convertUnit', () => {
  it('converts lengths and weights', () => {
    expect(convertUnit('length', 1, 'mi', 'km')).toBeCloseTo(1.609344)
    expect(convertUnit('weight', 1000, 'g', 'kg')).toBe(1)
  })
  it('converts temperatures', () => {
    expect(convertUnit('temperature', 100, 'c', 'f')).toBeCloseTo(212)
    expect(convertUnit('temperature', 32, 'f', 'c')).toBeCloseTo(0)
    expect(convertUnit('temperature', 0, 'c', 'k')).toBeCloseTo(273.15)
  })
  it('rejects unknown units and bad numbers', () => {
    expect(convertUnit('length', 1, 'm', 'zz')).toBeNull()
    expect(convertUnit('length', NaN, 'm', 'km')).toBeNull()
  })
  it('formats compactly', () => expect(formatNumber(1.60934400001)).toBe('1.60934'))
})

describe('makePassword', () => {
  const seeded = () => {
    let s = 7
    return (n: number) => ((s = (s * 1103515245 + 12345) % 2147483648), s % n)
  }
  it('respects length and clamps it', () => {
    expect(makePassword({ length: 20, upper: true, digits: true, symbols: true }, seeded())).toHaveLength(20)
    expect(makePassword({ length: 2, upper: false, digits: false, symbols: false }, seeded())).toHaveLength(8)
  })
  it('includes every chosen class', () => {
    const p = makePassword({ length: 12, upper: true, digits: true, symbols: true }, seeded())
    expect(p).toMatch(/[a-z]/)
    expect(p).toMatch(/[A-Z]/)
    expect(p).toMatch(/[0-9]/)
    expect(p).toMatch(/[^a-zA-Z0-9]/)
  })
})
