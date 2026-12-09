import { describe, expect, it, vi } from 'vitest'
import {
  EMPTY_DAILY_STATE,
  afterFailure,
  afterSkip,
  afterSuccess,
  backoffMs,
  daysToEvict,
  htmlToText,
  isAllowedImageUrl,
  isReusableLicence,
  localDay,
  newestDay,
  parseCandidate,
  parseCandidates,
  parseCategoryTitles,
  pickCategory,
  sanitizeCredit,
  sanitizeDailyState,
  seededOrder,
  shouldRefresh,
} from './dailyPhoto'
import { refreshDailyPhoto, type DailyDeps } from './dailyPhotoRefresh'

const page = (over: Record<string, unknown> = {}, meta: Record<string, string> = {}, info: Record<string, unknown> = {}) => ({
  title: 'File:Mountain lake at dawn.jpg',
  imageinfo: [
    {
      mime: 'image/jpeg',
      width: 6000,
      height: 4000,
      thumburl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/x.jpg/1920px-x.jpg',
      descriptionurl: 'https://commons.wikimedia.org/wiki/File:Mountain_lake_at_dawn.jpg',
      extmetadata: Object.fromEntries(
        Object.entries({
          LicenseShortName: 'CC BY-SA 4.0',
          LicenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
          Artist: '<a href="//commons.wikimedia.org/wiki/User:Ann" title="User:Ann">Ann &amp; Bo</a>',
          Categories: 'Lakes|Featured pictures of landscapes|Alps',
          ImageDescription: 'A calm lake',
          Restrictions: '',
          ...meta,
        }).map(([k, value]) => [k, { value }]),
      ),
      ...info,
    },
  ],
  ...over,
})

describe('parseCandidate', () => {
  it('accepts a good landscape and builds the credit', () => {
    const r = parseCandidate(page())
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.candidate.credit).toEqual({
      title: 'Mountain lake at dawn',
      author: 'Ann & Bo',
      authorUrl: 'https://commons.wikimedia.org/wiki/User:Ann',
      licence: 'CC BY-SA 4.0',
      licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Mountain_lake_at_dawn.jpg',
    })
  })
  const reject = (p: unknown, reason: string) => expect(parseCandidate(p)).toEqual({ ok: false, reason })
  it('rejects portrait, extreme panorama and tiny images', () => {
    reject(page({}, {}, { width: 3000, height: 4000 }), 'aspect')
    reject(page({}, {}, { width: 13000, height: 1400 }), 'aspect')
    reject(page({}, {}, { width: 800, height: 500 }), 'tiny')
  })
  it('rejects unreusable licences, non-free and restricted files', () => {
    for (const l of ['CC BY-NC 4.0', 'CC BY-ND 2.0', 'GFDL', 'All rights reserved', 'Fair use', ''])
      reject(page({}, { LicenseShortName: l }), 'licence')
    reject(page({}, { NonFree: 'true' }), 'nonfree')
    reject(page({}, { Restrictions: 'personality' }), 'restrictions')
  })
  it('accepts CC0, public domain and CC BY', () => {
    for (const l of ['CC0', 'Public domain', 'CC BY 2.0', 'CC BY 3.0 de', 'CC BY-SA 2.5']) expect(isReusableLicence(l)).toBe(true)
    expect(isReusableLicence('CC BY-NC-SA 4.0')).toBe(false)
  })
  it('rejects unsuitable content by categories and description', () => {
    reject(page({}, { Categories: 'Featured pictures of landscapes|Portrait photographs' }), 'content')
    reject(page({}, { ImageDescription: 'Aftermath of the battle' }), 'content')
    reject(page({}, { Categories: 'Buildings|Churches' }), 'category')
  })
  it('rejects missing author, foreign hosts and bad pages', () => {
    reject(page({}, { Artist: 'Unknown author' }), 'author')
    reject(page({}, { Artist: '' }), 'author')
    reject(page({}, {}, { thumburl: 'https://evil.example/x.jpg' }), 'host')
    reject(page({}, {}, { thumburl: 'http://thumb.wikimedia.org/x.jpg' }), 'host')
    reject(page({}, {}, { descriptionurl: 'https://evil.example/wiki/x' }), 'page')
    reject(page({}, {}, { mime: 'image/svg+xml' }), 'mime')
  })
  it('survives hostile shapes', () => {
    for (const bad of [null, 1, 'x', [], {}, { title: 'File:x.jpg' }, { title: 'File:x.jpg', imageinfo: [null] }, { title: 5 }]) {
      expect(parseCandidate(bad).ok).toBe(false)
    }
    reject(page({}, {}, { width: '6000' }), 'size')
    reject(page({}, {}, { width: NaN }), 'size')
    reject(page({}, {}, { extmetadata: null }), 'metadata')
    reject(page({}, {}, { extmetadata: { LicenseShortName: 'CC0' } }), 'licence')
  })
  it('strips markup, scripts and bidi controls from credit text, and refuses off-site author links', () => {
    const r = parseCandidate(page({}, { Artist: '<a href="https://evil.example/x">‮Eve<script>alert(1)</script></a>' }))
    expect(r.ok && r.candidate.credit.author).toBe('Eve alert(1)')
    expect(r.ok && r.candidate.credit.authorUrl).toBeNull()
    expect(htmlToText('a&#0;b &lt;i&gt; &#x1F600;')).toBe('ab <i> 😀')
  })
  it('does not use a javascript: licence url', () => {
    const r = parseCandidate(page({}, { LicenseUrl: 'javascript:alert(1)' }))
    expect(r.ok && r.candidate.credit.licenceUrl).toBeNull()
  })
})

describe('parseCandidates / titles', () => {
  it('keeps the asked order and drops rejects', () => {
    const a = page({ title: 'File:A b.jpg' })
    const bad = page({ title: 'File:C.jpg' }, { LicenseShortName: 'GFDL' })
    const b = page({ title: 'File:B.jpg' })
    const out = parseCandidates({ query: { pages: [b, bad, a] } }, ['File:A_b.jpg', 'File:C.jpg', 'File:B.jpg'])
    expect(out.map((c) => c.title)).toEqual(['A b', 'B'])
  })
  it('tolerates junk responses', () => {
    for (const j of [null, {}, { query: {} }, { query: { pages: 'x' } }, []]) expect(parseCandidates(j, ['File:A.jpg'])).toEqual([])
  })
  it('filters category titles', () => {
    const json = {
      query: {
        categorymembers: [
          { title: 'File:aaa.jpg' },
          { title: 'Category:x' },
          { title: 'File:bbb.svg' },
          { title: 7 },
          null,
          { title: 'File:ccc.JPEG' },
        ],
      },
    }
    expect(parseCategoryTitles(json)).toEqual(['File:aaa.jpg', 'File:ccc.JPEG'])
    expect(parseCategoryTitles('nope')).toEqual([])
    expect(
      parseCategoryTitles({ query: { categorymembers: Array.from({ length: 5000 }, () => ({ title: 'File:aaa.jpg' })) } }),
    ).toHaveLength(600)
  })
  it('allows only the two Wikimedia image hosts', () => {
    expect(isAllowedImageUrl('https://upload.wikimedia.org/a.jpg')).toBe(true)
    expect(isAllowedImageUrl('https://upload.wikimedia.org.evil.com/a.jpg')).toBe(false)
    expect(isAllowedImageUrl('https://user@upload.wikimedia.org/a.jpg')).toBe(false)
    expect(isAllowedImageUrl('https://upload.wikimedia.org:8443/a.jpg')).toBe(false)
  })
})

describe('sanitizeCredit', () => {
  it('round-trips a good credit and rejects garbage', () => {
    const r = parseCandidate(page())
    if (!r.ok) throw new Error('x')
    expect(sanitizeCredit(r.candidate.credit)).toEqual(r.candidate.credit)
    expect(sanitizeCredit({ ...r.candidate.credit, pageUrl: 'https://evil.example' })).toBeNull()
    expect(sanitizeCredit(null)).toBeNull()
    expect(sanitizeCredit({ ...r.candidate.credit, authorUrl: 'https://evil.example/u' })?.authorUrl).toBeNull()
  })
})

describe('seeding', () => {
  it('is stable per seed and differs by salt', () => {
    const items = Array.from({ length: 50 }, (_, i) => i)
    expect(seededOrder(items, 'd:0')).toEqual(seededOrder(items, 'd:0'))
    expect(seededOrder(items, 'd:0')).not.toEqual(seededOrder(items, 'd:1'))
    expect([...seededOrder(items, 'd:0')].sort((a, b) => a - b)).toEqual(items)
    expect(pickCategory('2026-11-24', 0)).toBe(pickCategory('2026-11-24', 0))
  })
})

describe('scheduling', () => {
  const at = (iso: string) => new Date(iso)
  it('formats the local day', () => expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05'))
  it('refreshes once per local day', () => {
    const now = new Date(2026, 10, 24, 9)
    expect(shouldRefresh(EMPTY_DAILY_STATE, now, true)).toBe(true)
    expect(shouldRefresh(afterSuccess(EMPTY_DAILY_STATE, '2026-11-24'), new Date(2026, 10, 24, 23), true)).toBe(false)
    expect(shouldRefresh(afterSuccess(EMPTY_DAILY_STATE, '2026-11-24'), new Date(2026, 10, 25, 0, 1), true)).toBe(true)
  })
  it('never refreshes offline', () => expect(shouldRefresh(EMPTY_DAILY_STATE, new Date(), false, true)).toBe(false))
  it('backs off after failures, capped, and reset by success', () => {
    expect([1, 2, 3].map(backoffMs)).toEqual([5 * 60_000, 10 * 60_000, 20 * 60_000])
    expect(backoffMs(99)).toBe(6 * 3600_000)
    const now = at('2026-11-24T10:00:00Z')
    const f = afterFailure(EMPTY_DAILY_STATE, now)
    expect(shouldRefresh(f, new Date(now.getTime() + 60_000), true)).toBe(false)
    expect(shouldRefresh(f, new Date(now.getTime() + 60_000), true, true)).toBe(true)
    expect(shouldRefresh(f, new Date(now.getTime() + 6 * 60_000), true)).toBe(true)
    expect(afterSuccess(f, '2026-11-24')).toMatchObject({ failures: 0, nextAttemptAt: 0 })
  })
  it('skip changes the salt for the day only', () => {
    const s = afterSkip(afterSkip(EMPTY_DAILY_STATE, '2026-11-24'), '2026-11-24')
    expect(s.salt).toBe(2)
    expect(afterSkip(s, '2026-11-25').salt).toBe(1)
  })
  it('repairs hostile stored state', () => {
    expect(sanitizeDailyState({ lastSuccessDay: 'yesterday', failures: -3, nextAttemptAt: 'x', salt: Infinity, saltDay: 5 })).toEqual(
      EMPTY_DAILY_STATE,
    )
    expect(sanitizeDailyState('x')).toEqual(EMPTY_DAILY_STATE)
  })
})

describe('cache eviction', () => {
  it('keeps the newest three', () => {
    expect(daysToEvict(['2026-11-20', '2026-11-24', '2026-11-22', '2026-11-23', '2026-11-24'])).toEqual(['2026-11-20'])
    expect(daysToEvict(['2026-11-24'])).toEqual([])
    expect(newestDay(['2026-11-22', '2026-11-24'])).toBe('2026-11-24')
    expect(newestDay([])).toBeNull()
  })
})

describe('refreshDailyPhoto', () => {
  const NOW = new Date(2026, 10, 24, 9)
  const fakeDeps = (over: Partial<DailyDeps<string>> = {}) => {
    let state = EMPTY_DAILY_STATE
    const stored = new Map<string, string>()
    const titles = Array.from({ length: 20 }, (_, i) => ({ title: `File:Pic ${i}.jpg` }))
    const deps: DailyDeps<string> = {
      listCategory: vi.fn(async () => ({ query: { categorymembers: titles } })),
      imageInfo: vi.fn(async (t: string[]) => ({
        query: {
          pages: t.map((title) => page({ title }, {}, { thumburl: `https://thumb.wikimedia.org/${encodeURIComponent(title)}.jpg` })),
        },
      })),
      download: vi.fn(async (u: string) => `blob:${u}`),
      process: vi.fn(async (b: string) => ({ blob: b, width: 1920, height: 1080 })),
      save: vi.fn(async (r) => void stored.set(r.day, r.blob)),
      listDays: vi.fn(async () => [...stored.keys()]),
      remove: vi.fn(async (d: string) => void stored.delete(d)),
      loadState: () => state,
      saveState: (s) => (state = s),
      ...over,
    }
    return {
      deps,
      stored,
      get state() {
        return state
      },
    }
  }
  it('downloads, stores and marks the day done', async () => {
    const f = fakeDeps()
    expect(await refreshDailyPhoto(f.deps, NOW, { online: true })).toEqual({ status: 'fresh', day: '2026-11-24' })
    expect(f.stored.size).toBe(1)
    expect(f.state.lastSuccessDay).toBe('2026-11-24')
    expect(await refreshDailyPhoto(f.deps, NOW, { online: true })).toEqual({ status: 'skipped' })
    expect(f.deps.listCategory).toHaveBeenCalledTimes(1)
  })
  it('does nothing offline, not even a failure', async () => {
    const f = fakeDeps()
    expect(await refreshDailyPhoto(f.deps, NOW, { online: false, force: true })).toEqual({ status: 'skipped' })
    expect(f.deps.listCategory).not.toHaveBeenCalled()
    expect(f.state.failures).toBe(0)
  })
  it('on a network failure keeps the cache and backs off', async () => {
    const f = fakeDeps({ listCategory: async () => Promise.reject(new TypeError('Failed to fetch')) })
    f.stored.set('2026-11-23', 'yesterday')
    expect(await refreshDailyPhoto(f.deps, NOW, { online: true })).toEqual({ status: 'failed' })
    expect(f.stored.get('2026-11-23')).toBe('yesterday')
    expect(f.state.failures).toBe(1)
    expect(await refreshDailyPhoto(f.deps, new Date(NOW.getTime() + 60_000), { online: true })).toEqual({ status: 'skipped' })
  })
  it('hostile API responses fail safely', async () => {
    for (const bad of [null, 'x', {}, { query: { categorymembers: 'x' } }, { query: { categorymembers: [] } }]) {
      const f = fakeDeps({ listCategory: async () => bad })
      expect((await refreshDailyPhoto(f.deps, NOW, { online: true })).status).toBe('failed')
    }
    const f = fakeDeps({ imageInfo: async () => '<html>' })
    expect((await refreshDailyPhoto(f.deps, NOW, { online: true })).status).toBe('failed')
    expect(f.deps.download).not.toHaveBeenCalled()
  })
  it('skips undecodable, tiny and portrait results and picks the next candidate', async () => {
    let n = 0
    const f = fakeDeps({
      process: vi.fn(async (b: string) => {
        n++
        if (n === 1) return null
        if (n === 2) return { blob: b, width: 900, height: 1600 }
        return { blob: b, width: 1920, height: 1080 }
      }),
    })
    expect((await refreshDailyPhoto(f.deps, NOW, { online: true })).status).toBe('fresh')
    expect(f.deps.download).toHaveBeenCalledTimes(3)
  })
  it('moves on when one download fails, and gives up after a bounded number', async () => {
    let n = 0
    const f = fakeDeps({ download: vi.fn(async (u: string) => (++n === 1 ? Promise.reject(new Error('x')) : `blob:${u}`)) })
    expect((await refreshDailyPhoto(f.deps, NOW, { online: true })).status).toBe('fresh')
    const g = fakeDeps({ process: async () => null })
    expect((await refreshDailyPhoto(g.deps, NOW, { online: true })).status).toBe('failed')
    expect(g.deps.download).toHaveBeenCalledTimes(4)
  })
  it('evicts to three days', async () => {
    const f = fakeDeps()
    for (const d of ['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23']) f.stored.set(d, d)
    await refreshDailyPhoto(f.deps, NOW, { online: true })
    expect([...f.stored.keys()].sort()).toEqual(['2026-11-22', '2026-11-23', '2026-11-24'])
  })
  it('force replaces today, and a skip picks a different order', async () => {
    const f = fakeDeps()
    await refreshDailyPhoto(f.deps, NOW, { online: true })
    const first = f.stored.get('2026-11-24')
    f.deps.saveState(afterSkip(f.deps.loadState(), '2026-11-24'))
    expect(await refreshDailyPhoto(f.deps, NOW, { online: true, force: true })).toMatchObject({ status: 'fresh' })
    expect(f.stored.size).toBe(1)
    expect(f.stored.get('2026-11-24')).not.toBe(first)
  })
  it('a forced refresh ignores the backoff', async () => {
    const f = fakeDeps()
    f.deps.saveState(afterFailure(afterFailure(EMPTY_DAILY_STATE, NOW), NOW))
    expect((await refreshDailyPhoto(f.deps, NOW, { online: true })).status).toBe('skipped')
    expect((await refreshDailyPhoto(f.deps, NOW, { online: true, force: true })).status).toBe('fresh')
  })
})
