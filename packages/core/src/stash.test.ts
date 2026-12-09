import { describe, expect, it } from 'vitest'
import {
  addStash,
  emptyStash,
  insertStash,
  isStashableUrl,
  makeStash,
  MAX_NAME,
  MAX_TITLE,
  planStash,
  removeStash,
  removeStashTab,
  renameStash,
  restoreOrder,
  sanitiseStash,
  searchStashes,
  skippedSummary,
  type StashState,
} from './stash'
import { parseBackup } from './backup'
import { buildExport, createWorkspace } from './workspace'

const opts = { includePinned: false, dedupe: true }

describe('isStashableUrl', () => {
  it('accepts http(s) only', () => {
    expect(isStashableUrl('https://a.com/x?y=1')).toBe(true)
    expect(isStashableUrl('http://wiki/page')).toBe(true)
    for (const bad of [
      'javascript:alert(1)',
      'data:text/html,hi',
      'file:///etc/passwd',
      'chrome://settings',
      'chrome-extension://abc/newtab.html',
      'about:blank',
      'blob:https://a.com/x',
      '',
      'nope',
      42,
      undefined,
    ])
      expect(isStashableUrl(bad)).toBe(false)
    expect(isStashableUrl('https://a.com/' + 'x'.repeat(5000))).toBe(false)
  })
})

describe('planStash', () => {
  const raw = [
    { id: 1, url: 'chrome://newtab/', title: 'New Tab' },
    { id: 2, url: 'https://a.com/', title: 'A', pinned: true },
    { id: 3, url: 'https://b.com/', title: 'B' },
    { id: 4, url: 'https://b.com/', title: 'B again' },
    { id: 5, url: 'javascript:void(0)', title: 'x' },
    { id: 6, url: 'https://c.com/', title: '' },
  ]
  it('skips internal, pinned (by default) and duplicates, and counts them', () => {
    const p = planStash(raw, opts)
    expect(p.tabs.map((t) => t.url)).toEqual(['https://b.com/', 'https://c.com/'])
    expect(p.skipped).toEqual({ internal: 2, pinned: 1, duplicate: 1 })
    expect(p.closableIds).toEqual([3, 4, 6])
    expect(p.tabs[1].title).toBe('c.com')
  })
  it('can include pinned and keep duplicates', () => {
    const p = planStash(raw, { includePinned: true, dedupe: false })
    expect(p.tabs).toHaveLength(4)
    expect(p.tabs[0]).toEqual({ url: 'https://a.com/', title: 'A', pinned: true })
  })
  it('treats missing url (no tabs permission) as skipped, and trims long titles', () => {
    const p = planStash(
      [
        { id: 1, title: 'secret' },
        { id: 2, url: 'https://a.com/', title: 'x'.repeat(1000) },
      ],
      opts,
    )
    expect(p.skipped.internal).toBe(1)
    expect(p.tabs[0].title).toHaveLength(MAX_TITLE)
  })
  it('handles 500 tabs', () => {
    const many = Array.from({ length: 500 }, (_, i) => ({ id: i, url: `https://a.com/${i % 400}`, title: `t${i}` }))
    const p = planStash(many, opts)
    expect(p.tabs).toHaveLength(400)
    expect(p.skipped.duplicate).toBe(100)
  })
})

describe('sanitiseStash', () => {
  it('survives garbage', () => {
    for (const bad of [null, 1, 'x', [], {}, { sessions: 5 }, { sessions: [null, 3, { tabs: 'no' }] }])
      expect(sanitiseStash(bad)).toEqual(emptyStash())
  })
  it('drops unsafe tabs and empty stashes, clamps text, uniquifies ids', () => {
    const s = sanitiseStash({
      sessions: [
        {
          id: 'a',
          name: 'n'.repeat(500),
          createdAt: 5,
          tabs: [{ url: 'javascript:1', title: 'x' }, { url: 'https://ok.com/', title: 'ok', pinned: true }, { url: 'file:///x' }],
        },
        { id: 'a', name: 'dup', createdAt: 6, tabs: [{ url: 'https://z.com/' }] },
        { id: 'empty', tabs: [{ url: 'data:x' }] },
      ],
    })
    expect(s.sessions).toHaveLength(2)
    expect(s.sessions[0].name).toHaveLength(MAX_NAME)
    expect(s.sessions[0].tabs).toEqual([{ url: 'https://ok.com/', title: 'ok', pinned: true }])
    expect(s.sessions[1].id).not.toBe('a')
    expect(s.sessions[1].tabs[0].title).toBe('z.com')
  })
  it('round-trips valid state', () => {
    const s = addStash(emptyStash(), makeStash('1', 1000, [{ url: 'https://a.com/', title: 'A' }], 'Work'))
    expect(sanitiseStash(JSON.parse(JSON.stringify(s)))).toEqual(s)
  })
})

describe('stash actions', () => {
  const t = (n: string) => ({ url: `https://${n}.com/`, title: n })
  let s: StashState = emptyStash()
  s = addStash(s, makeStash('1', 1, [t('a'), t('b')], 'Research'))
  s = addStash(s, makeStash('2', 2, [t('c')], 'Trip'))
  it('adds newest first, names by date when blank', () => {
    expect(s.sessions.map((x) => x.id)).toEqual(['2', '1'])
    expect(makeStash('x', Date.now(), [t('a')], '  ').name).toMatch(/^\d{1,2} [A-Z][a-z]{2}, \d\d:\d\d$/)
  })
  it('renames, and blank falls back to the date', () => {
    expect(renameStash(s, '1', 'New').sessions[1].name).toBe('New')
    expect(renameStash(s, '1', ' ').sessions[1].name).toMatch(/:/)
  })
  it('deletes and undoes at the same position', () => {
    const del = removeStash(s, '2')
    expect(del.sessions).toHaveLength(1)
    expect(insertStash(del, s.sessions[0], 0)).toEqual(s)
    expect(insertStash(s, s.sessions[0], 0)).toBe(s)
    expect(insertStash(del, s.sessions[0], 99).sessions[1].id).toBe('2')
  })
  it('removes a tab and the stash when it empties', () => {
    expect(removeStashTab(s, '1', 0).sessions[1].tabs).toEqual([t('b')])
    expect(removeStashTab(s, '2', 0).sessions.map((x) => x.id)).toEqual(['1'])
  })
  it('searches names, titles and addresses', () => {
    expect(searchStashes(s, '').length).toBe(2)
    expect(searchStashes(s, 'trip')[0].tabs).toEqual([0])
    expect(searchStashes(s, 'b.com').map((h) => [h.stash.id, h.tabs])).toEqual([['1', [1]]])
    expect(searchStashes(s, 'research a')[0].tabs).toEqual([0, 1])
    expect(searchStashes(s, 'zzz')).toEqual([])
  })
})

describe('restoreOrder and summary', () => {
  it('puts pinned first and drops unsafe addresses', () => {
    const out = restoreOrder([
      { url: 'https://a.com/', title: 'a' },
      { url: 'javascript:1', title: 'bad' },
      { url: 'https://p.com/', title: 'p', pinned: true },
    ])
    expect(out.map((x) => x.title)).toEqual(['p', 'a'])
  })
  it('summarises skipped tabs', () => {
    expect(skippedSummary({ internal: 0, pinned: 0, duplicate: 0 })).toBe('')
    expect(skippedSummary({ internal: 1, pinned: 2, duplicate: 3 })).toBe('Left out: 1 browser or extension page, 2 pinned, 3 duplicates.')
  })
})

describe('stash in backups', () => {
  const ws = createWorkspace(0)
  const state = addStash(emptyStash(), makeStash('1', 1000, [{ url: 'https://a.com/', title: 'A' }], 'Work'))
  it('round-trips through export and import', () => {
    const r = parseBackup(JSON.stringify(buildExport(ws, new Date(0), state)), ws)
    expect(r.ok && r.stash).toEqual(state)
  })
  it('omits the section when there are no stashes, and import then leaves stashes alone', () => {
    const text = JSON.stringify(buildExport(ws, new Date(0), emptyStash()))
    expect(text).not.toContain('"stash"')
    const r = parseBackup(text, ws)
    expect(r.ok && r.stash).toBeUndefined()
  })
  it('sanitises an imported stash and warns about what was dropped', () => {
    const bad = { version: 1, sessions: [{ id: 'x', name: 'n', tabs: [{ url: 'javascript:alert(1)', title: 't' }] }, ...state.sessions] }
    const r = parseBackup(JSON.stringify({ ...buildExport(ws, new Date(0)), stash: bad }), ws)
    expect(r.ok && r.stash?.sessions.map((s) => s.id)).toEqual(['1'])
    expect(r.ok && r.preview.warnings.join(' ')).toContain('1 stashed sessions')
  })
  it('a garbage stash section imports as empty rather than failing the backup', () => {
    const r = parseBackup(JSON.stringify({ ...buildExport(ws, new Date(0)), stash: 'nope' }), ws)
    expect(r.ok && r.stash?.sessions).toEqual([])
  })
})
