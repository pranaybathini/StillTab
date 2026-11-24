import { describe, expect, it } from 'vitest'
import { formatCountdown, formatTabTitle, tabLetter } from './tabAppearance'

describe('tab appearance text', () => {
  it('formats countdowns, rounding up', () => {
    expect(formatCountdown(25 * 60_000)).toBe('25:00')
    expect(formatCountdown(59_001)).toBe('01:00')
    expect(formatCountdown(0)).toBe('00:00')
    expect(formatCountdown(-5)).toBe('00:00')
    expect(formatCountdown(3_725_000)).toBe('1:02:05')
  })
  it('puts the timer in front only while running', () => {
    expect(formatTabTitle('Home', undefined)).toBe('Home')
    expect(formatTabTitle('Home', 90_000)).toBe('01:30 · Home')
  })
  it('picks a letter for the tab icon', () => {
    expect(tabLetter('new tab')).toBe('N')
    expect(tabLetter('  ✨ étude')).toBe('É')
    expect(tabLetter('日本')).toBe('日')
    expect(tabLetter('!!!')).toBe('•')
    expect(tabLetter('')).toBe('•')
  })
})

describe('tab icon settings load leniently', () => {
  it('old values still load and new fields default', async () => {
    const { createWorkspace, sanitizeWorkspace, TAB_GLYPHS } = await import('./index')
    const base = createWorkspace(0) as unknown as Record<string, unknown>
    const { tabGlyph: _g, tabTileColor: _c, ...old } = base
    for (const tabIcon of ['default', 'emoji', 'letter', 'clock']) {
      const w = sanitizeWorkspace({ ...old, tabIcon, tabEmoji: '🌿' }, createWorkspace(0))
      expect(w.tabIcon).toBe(tabIcon)
      expect(w.tabEmoji).toBe('🌿')
      expect(w.tabGlyph).toBe('leaf')
      expect(w.tabTileColor).toBe('sage')
    }
    expect(createWorkspace(0).tabEmoji).toBe('🌙')
    expect(TAB_GLYPHS).toHaveLength(24)
  })
  it('accepts the new glyph mode and rejects junk ids', async () => {
    const { createWorkspace, sanitizeWorkspace } = await import('./index')
    const base = createWorkspace(0) as unknown as Record<string, unknown>
    const ok = sanitizeWorkspace({ ...base, tabIcon: 'glyph', tabGlyph: 'moon', tabTileColor: 'sky' }, createWorkspace(0))
    expect([ok.tabIcon, ok.tabGlyph, ok.tabTileColor]).toEqual(['glyph', 'moon', 'sky'])
    const bad = sanitizeWorkspace({ ...base, tabIcon: 'glyph', tabGlyph: '<script>', tabTileColor: 5 }, createWorkspace(0))
    expect([bad.tabGlyph, bad.tabTileColor]).toEqual(['leaf', 'sage'])
  })
})
