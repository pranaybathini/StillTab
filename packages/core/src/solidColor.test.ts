import { describe, expect, it } from 'vitest'
import { inkFor, normalizeHex, parseSolidId, solidId } from './solidColor'

describe('solid colour backgrounds', () => {
  it('normalises hex input', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc')
    expect(normalizeHex(' 1a2b3c ')).toBe('#1a2b3c')
  })
  it('rejects anything that is not a hex colour', () => {
    for (const bad of ['', 'red', '#12', '#12345', '#gggggg', 'url(x)', '#1234567']) expect(normalizeHex(bad)).toBeNull()
  })
  it('round-trips through the background id', () => {
    expect(solidId('#336699')).toBe('solid:#336699')
    expect(parseSolidId('solid:#336699')).toBe('#336699')
    expect(parseSolidId('solid:javascript')).toBeNull()
    expect(parseSolidId('misty-hills')).toBeNull()
    expect(solidId('nope')).toBeNull()
  })
  it('picks readable ink', () => {
    expect(inkFor('#ffffff')).toBe('dark')
    expect(inkFor('#000000')).toBe('light')
    expect(inkFor('#d9d8d2')).toBe('dark')
    expect(inkFor('#2c3a33')).toBe('light')
    expect(inkFor('nope')).toBe('light')
  })
})

describe('hsv helpers', () => {
  it('converts primaries and greys', async () => {
    const { hsvToHex, hexToHsv } = await import('./solidColor')
    expect(hsvToHex({ h: 0, s: 1, v: 1 })).toBe('#ff0000')
    expect(hsvToHex({ h: 120, s: 1, v: 1 })).toBe('#00ff00')
    expect(hsvToHex({ h: 240, s: 1, v: 1 })).toBe('#0000ff')
    expect(hsvToHex({ h: 360, s: 0, v: 1 })).toBe('#ffffff')
    expect(hsvToHex({ h: 10, s: 5, v: -1 })).toBe('#000000')
    expect(hexToHsv('#808080')).toEqual({ h: 0, s: 0, v: 128 / 255 })
    expect(hexToHsv('f00')).toEqual({ h: 0, s: 1, v: 1 })
    expect(hexToHsv('nope')).toBeNull()
  })
  it('round-trips hex', async () => {
    const { hsvToHex, hexToHsv } = await import('./solidColor')
    for (const hex of ['#2c3a33', '#c9d6b4', '#4e6b4b', '#fe01a3', '#123456']) {
      expect(hsvToHex(hexToHsv(hex)!)).toBe(hex)
    }
  })
})
