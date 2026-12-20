import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FEATURES, GROUPS, featureBySlug, postWords } from './index'

const TITLE_SUFFIX = ' · Stilltab'.length
const text = (f: (typeof FEATURES)[number]) => [f.h1, ...f.moment, ...f.body, f.tip, ...f.steps, ...f.good].join(' ')

const BANNED = [
  'seamless',
  'unlock',
  'elevate',
  'supercharge',
  'game-changer',
  'game changer',
  'fast-paced',
  "whether you're",
  'whether you are',
  'not just',
  'dive into',
  'delve',
  'tapestry',
  'leverage',
  'streamline',
  'effortless',
  'revolutioni',
  'cutting-edge',
  'world of',
  'journey',
  'ever-evolving',
  "in today's",
  'at your fingertips',
  'next level',
  'boost your productivity',
  'look no further',
  'say goodbye',
  'imagine',
  'in the digital age',
  'robust',
  'empower',
  'curated',
  'holistic',
  'transform your',
  'a breath of fresh air',
]
// Claims we never make (see docs/STORE-LISTING.md, "Not claimed").
const FORBIDDEN_CLAIMS = ['free forever', 'nothing leaves your device', 'pro plan', 'upgrade to pro', 'subscription']

const syllables = (w: string) => {
  w = w.toLowerCase().replace(/[^a-z]/g, '')
  if (!w) return 0
  if (w.length <= 3) return 1
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '')
  return Math.max(1, (w.match(/[aeiouy]{1,2}/g) ?? []).length)
}
/** Flesch-Kincaid grade level. */
const grade = (t: string) => {
  const sentences = Math.max(1, (t.match(/[.!?](\s|$)/g) ?? []).length)
  const words = t.split(/\s+/).filter((w) => /[a-z]/i.test(w))
  const syl = words.reduce((n, w) => n + syllables(w), 0)
  return 0.39 * (words.length / sentences) + 11.8 * (syl / words.length) - 15.59
}

describe('feature posts', () => {
  it('has a post for every group', () => {
    for (const g of GROUPS)
      expect(
        FEATURES.some((f) => f.group === g.id),
        g.id,
      ).toBe(true)
  })
  it('has unique slugs and names', () => {
    expect(new Set(FEATURES.map((f) => f.slug)).size).toBe(FEATURES.length)
    expect(new Set(FEATURES.map((f) => f.keyword)).size).toBe(FEATURES.length)
  })
  it.each(FEATURES.map((f) => [f.slug, f] as const))('%s: metadata', (_, f) => {
    expect(f.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    expect(f.title.length + TITLE_SUFFIX, `title "${f.title}"`).toBeGreaterThanOrEqual(50)
    expect(f.title.length + TITLE_SUFFIX, `title "${f.title}"`).toBeLessThanOrEqual(60)
    expect(f.description.length, `description (${f.description.length})`).toBeGreaterThanOrEqual(140)
    expect(f.description.length, `description (${f.description.length})`).toBeLessThanOrEqual(160)
    expect(f.alt.length).toBeGreaterThanOrEqual(30)
    expect(f.alt.length).toBeLessThanOrEqual(125)
    expect(existsSync(join(__dirname, '../../public/blog', `${f.slug}.jpg`)), 'screenshot file').toBe(true)
    for (const g of f.gallery ?? []) expect(existsSync(join(__dirname, '../../public/blog', `${g.shot}.jpg`)), g.shot).toBe(true)
  })
  it.each(FEATURES.map((f) => [f.slug, f] as const))('%s: keyword placement', (_, f) => {
    const k = f.keyword.toLowerCase()
    expect(f.title.toLowerCase(), 'title').toContain(k)
    expect(f.h1.toLowerCase(), 'h1').toContain(k)
    expect(f.moment.join(' ').toLowerCase(), 'opening scene').toContain(k)
    const all = text(f).toLowerCase()
    expect(all.split(k).length - 1, 'keyword used at most 6 times').toBeLessThanOrEqual(6)
  })
  it.each(FEATURES.map((f) => [f.slug, f] as const))('%s: length, readability, voice', (_, f) => {
    const n = postWords(f)
    expect(n, `words (${n})`).toBeGreaterThanOrEqual(300)
    expect(n, `words (${n})`).toBeLessThanOrEqual(600)
    expect(grade(text(f)), 'reading grade').toBeLessThanOrEqual(9)
    const all = text(f).toLowerCase()
    for (const b of BANNED) expect(all, `banned phrase "${b}"`).not.toContain(b)
    for (const b of FORBIDDEN_CLAIMS) expect(all, `unsupported claim "${b}"`).not.toContain(b)
    expect(all, 'no em dashes').not.toContain('—')
    expect(f.moment.length).toBeGreaterThanOrEqual(1)
    expect(f.moment.length).toBeLessThanOrEqual(3)
    expect(f.tip.split(/\s+/).length, 'tip words').toBeGreaterThanOrEqual(30)
    expect(f.body.length).toBeGreaterThanOrEqual(2)
    expect(f.good.length).toBeGreaterThanOrEqual(3)
  })
  it.each(FEATURES.map((f) => [f.slug, f] as const))('%s: related links resolve', (_, f) => {
    expect(f.related.length).toBeGreaterThanOrEqual(2)
    expect(f.related.length).toBeLessThanOrEqual(3)
    for (const s of f.related) {
      expect(featureBySlug(s), `related "${s}"`).toBeDefined()
      expect(s).not.toBe(f.slug)
    }
  })
  it('opens every post differently', () => {
    const starts = FEATURES.map((f) => f.moment[0]!.split(/\s+/).slice(0, 2).join(' ').toLowerCase())
    const dupes = starts.filter((s, i) => starts.indexOf(s) !== i)
    expect(dupes, 'repeated first two words').toEqual([])
  })
  it('does not lean on one sentence shape', () => {
    const firsts = FEATURES.map((f) => f.moment[0]!.split(/\s+/)[0]!.toLowerCase())
    for (const w of new Set(firsts)) expect(firsts.filter((x) => x === w).length, `"${w}" opens too many posts`).toBeLessThanOrEqual(4)
  })
})
