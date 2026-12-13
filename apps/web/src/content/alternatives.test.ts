import { describe, expect, it } from 'vitest'
import { FEATURES } from './index'
import { ALTERNATIVES } from './alternatives'

const prose = (a: (typeof ALTERNATIVES)[number]) => [
  a.h1,
  a.title,
  a.description,
  ...a.intro,
  ...a.sections.flatMap((s) => s.paragraphs),
  ...a.stayWith,
  ...a.switchIf,
  a.trying,
  ...a.faq.flatMap((f) => [f.q, f.a]),
]

describe('alternatives', () => {
  it('has unique slugs', () => {
    expect(new Set(ALTERNATIVES.map((a) => a.slug)).size).toBe(ALTERNATIVES.length)
  })

  it.each(ALTERNATIVES)('$slug names its keyword in the title and the heading', (a) => {
    expect(a.title.toLowerCase()).toContain(a.keyword.split(' ')[0])
    expect(a.h1.toLowerCase()).toContain(a.name.toLowerCase())
  })

  it.each(ALTERNATIVES)('$slug keeps its description short enough for search results', (a) => {
    expect(a.description.length).toBeLessThanOrEqual(160)
  })

  it.each(ALTERNATIVES)('$slug links only to guides that exist', (a) => {
    for (const g of a.guides) expect(FEATURES.some((f) => f.slug === g)).toBe(true)
  })

  it.each(ALTERNATIVES)('$slug follows the writing rules', (a) => {
    for (const t of prose(a)) {
      expect(t, `colon in prose: ${t}`).not.toMatch(/:/)
      expect(t, `comma before and/or: ${t}`).not.toMatch(/, (and|or) /)
    }
  })
})
