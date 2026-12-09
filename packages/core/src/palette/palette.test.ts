import { describe, expect, it } from 'vitest'
import {
  allBangs,
  bangUrl,
  BOOST_CAP,
  DEFAULT_BANGS,
  evaluate,
  frecency,
  fuzzyScore,
  parseBang,
  parseBangCommand,
  parseQuickTask,
  quickAnswer,
  rank,
  recordUse,
  sanitiseBangs,
  SCORE,
  suggestBangs,
} from './index'

describe('fuzzyScore tiers', () => {
  it('orders exact > prefix > word boundary > substring > subsequence > typo', () => {
    const exact = fuzzyScore('focus', 'Focus')
    const prefix = fuzzyScore('foc', 'Focus timer')
    const word = fuzzyScore('timer', 'Focus timer')
    const sub = fuzzyScore('ocu', 'Focus timer')
    const subseq = fuzzyScore('fct', 'Focus timer')
    const typo = fuzzyScore('fcous', 'Focus timer')
    expect(exact).toBeGreaterThan(prefix)
    expect(prefix).toBeGreaterThan(word)
    expect(word).toBeGreaterThan(sub)
    expect(sub).toBeGreaterThan(subseq)
    expect(subseq).toBeGreaterThan(typo)
    expect(typo).toBeGreaterThan(0)
  })
  it('requires every token and ignores case and accents', () => {
    expect(fuzzyScore('start focus', 'Start a Focus timer')).toBeGreaterThan(0)
    expect(fuzzyScore('start zebra', 'Start a Focus timer')).toBe(0)
    expect(fuzzyScore('cafe', 'Café')).toBeGreaterThanOrEqual(SCORE.prefix - 99)
  })
  it('is modest about typos: short tokens and big edits do not match', () => {
    expect(fuzzyScore('fs', 'Focus timer')).toBe(0) // two letters never match as a scattered subsequence
    expect(fuzzyScore('tsk', 'Calendar')).toBe(0)
    expect(fuzzyScore('wetaher', 'Weather')).toBe(SCORE.typo) // swap
    expect(fuzzyScore('wxxther', 'Weather')).toBe(0)
  })
  it('returns 0 for an empty query', () => expect(fuzzyScore('  ', 'x')).toBe(0))
})

describe('rank', () => {
  const items = [
    { id: 'a', title: 'Dark theme' },
    { id: 'b', title: 'Toggle dark mode' },
    { id: 'c', title: 'Darkroom', keywords: 'photo' },
    { id: 'd', title: 'Weather' },
  ]
  const now = 1_700_000_000_000
  it('puts prefix before word-boundary matches and drops non-matches', () => {
    const r = rank(items, 'dark', [], now).map((x) => x.item.id)
    expect(r).toEqual(['c', 'a', 'b']) // shorter prefix match first
  })
  it('keeps input order for ties (stable)', () => {
    const same = [
      { id: '1', title: 'Alpha one' },
      { id: '2', title: 'Alpha one' },
      { id: '3', title: 'Alpha one' },
    ]
    expect(rank(same, 'alpha', [], now).map((x) => x.item.id)).toEqual(['1', '2', '3'])
  })
  it('uses keywords at lower weight', () => {
    const r = rank(items, 'photo', [], now)
    expect(r.map((x) => x.item.id)).toEqual(['c'])
  })
  it('frecency reorders inside a tier but never across tiers', () => {
    const used = recordUse(recordUse(recordUse([], 'b', now), 'b', now), 'b', now)
    expect(rank(items, 'dark', used, now).map((x) => x.item.id)[2]).toBe('b') // prefix still wins over a boosted word match
    const tier = [
      { id: 'x', title: 'Notes pad' },
      { id: 'y', title: 'Notes book' },
    ]
    expect(rank(tier, 'notes', recordUse([], 'y', now), now).map((x) => x.item.id)).toEqual(['y', 'x'])
  })
  it('lists most-used first for an empty query and respects the limit', () => {
    const used = recordUse([], 'd', now)
    expect(rank(items, '', used, now, 2).map((x) => x.item.id)).toEqual(['d', 'a'])
  })
})

describe('frecency and recents', () => {
  const now = 1_700_000_000_000
  it('decays with a two week half-life', () => {
    const r = { id: 'a', count: 4, last: now }
    expect(frecency(r, now)).toBe(4)
    expect(frecency(r, now + 14 * 86_400_000)).toBeCloseTo(2)
    expect(frecency(undefined, now)).toBe(0)
  })
  it('caps the boost below the tier gap', () => {
    expect(BOOST_CAP).toBeLessThan(SCORE.prefix - SCORE.word)
  })
  it('counts repeats and trims the list', () => {
    let list = recordUse([], 'a', now)
    list = recordUse(list, 'a', now + 1)
    expect(list).toEqual([{ id: 'a', count: 2, last: now + 1 }])
    for (let i = 0; i < 100; i++) list = recordUse(list, `id${i}`, now + 2 + i)
    expect(list.length).toBeLessThanOrEqual(40)
  })
})

describe('evaluate', () => {
  it.each([
    ['1+2*3', 7],
    ['(1+2)*3', 9],
    ['2^3^2', 512],
    ['-4 + 10', 6],
    ['10 % 3', 1],
    ['50%', 0.5],
    ['sqrt(16) + 1', 5],
    ['2 x 3', 6],
    ['1,000 + 1', 1001],
    ['pi', Math.PI],
    ['1.5e3', 1500],
  ])('%s', (src, out) => expect(evaluate(src)).toBeCloseTo(out))
  it.each([
    '',
    '1+',
    '(1',
    'alert(1)',
    'constructor',
    '1 2',
    'sqrt',
    '1/0',
    'process.exit()',
    '__proto__',
    '((((((((((((((((((((((1))))))))))))))))))))))',
  ])('rejects %j', (src) => expect(evaluate(src)).toBeNull())
})

describe('quickAnswer', () => {
  it('answers sums and ignores plain words and numbers', () => {
    expect(quickAnswer('12*12')?.text).toBe('144')
    expect(quickAnswer('= 2+2')?.text).toBe('4')
    expect(quickAnswer('cats')).toBeNull()
    expect(quickAnswer('42')).toBeNull()
    expect(quickAnswer('e-mail')).toBeNull()
  })
  it('percent of', () => expect(quickAnswer('20% of 150')?.text).toBe('30'))
  it('converts units and temperature', () => {
    expect(quickAnswer('5 km to mi')?.text).toBe('3.106855 mi')
    expect(quickAnswer('100 c to f')?.text).toBe('212 °F')
    expect(quickAnswer('2 hours in min')?.text).toBe('120 min')
    expect(quickAnswer('1 gb to mb')?.text).toBe('1,024 mb')
  })
  it('refuses unlike dimensions', () => expect(quickAnswer('5 km to kg')).toBeNull())
})

describe('bangs', () => {
  const bangs = allBangs([])
  it('parses leading and trailing bangs', () => {
    expect(parseBang('!yt lo-fi beats', bangs)).toMatchObject({ bang: { trigger: 'yt' }, text: 'lo-fi beats' })
    expect(parseBang('react hooks !gh', bangs)).toMatchObject({ bang: { trigger: 'gh' }, text: 'react hooks' })
    expect(parseBang('!g', bangs)).toMatchObject({ text: '' })
    expect(parseBang('!nope x', bangs)).toBeNull()
    expect(parseBang('hello', bangs)).toBeNull()
  })
  it('encodes the query', () => expect(bangUrl(DEFAULT_BANGS[0], 'a b&c')).toBe('https://www.google.com/search?q=a%20b%26c'))
  it('suggests by prefix', () => expect(suggestBangs('!y', bangs).map((b) => b.trigger)).toEqual(['yt']))
  it('custom bangs override defaults', () => {
    const custom = sanitiseBangs([{ trigger: '!g', url: 'https://example.com/?q=%s' }])
    expect(allBangs(custom)[0].url).toBe('https://example.com/?q={q}')
    expect(allBangs(custom).filter((b) => b.trigger === 'g')).toHaveLength(1)
  })
  it('sanitise rejects unsafe templates', () => {
    expect(
      sanitiseBangs([{ trigger: 'x', url: 'javascript:alert({q})' }, { trigger: 'y', url: 'http://a.com/{q}' }, { trigger: 'z' }, 4]),
    ).toEqual([])
  })
  it('parses add/remove commands', () => {
    expect(parseBangCommand('bang add !r https://reddit.com/search?q=%s')).toMatchObject({
      kind: 'add',
      bang: { trigger: 'r', name: 'reddit.com' },
    })
    expect(parseBangCommand('bang remove !r')).toEqual({ kind: 'remove', trigger: 'r' })
    expect(parseBangCommand('bang add !r http://x.com')).toMatchObject({ kind: 'invalid' })
    expect(parseBangCommand('hello')).toBeNull()
  })
})

describe('parseQuickTask', () => {
  it('reads the title', () => {
    expect(parseQuickTask('task: buy milk')).toBe('buy milk')
    expect(parseQuickTask('Todo: call  mum')).toBe('call mum')
    expect(parseQuickTask('task:')).toBeNull()
    expect(parseQuickTask('tasks')).toBeNull()
  })
})
