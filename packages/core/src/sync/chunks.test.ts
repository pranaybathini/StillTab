import { describe, expect, it } from 'vitest'
import { createWorkspace } from '../workspace'
import {
  buildWrite,
  chunkKey,
  encodeSection,
  itemBytes,
  LIMITS,
  MANIFEST_KEY,
  parseManifest,
  readRemote,
  splitText,
  SYNC_FORMAT,
  KEY_PREFIX,
} from './chunks'
import { applySections, extractSections, readShortcutsValue, SECTION_IDS } from './sections'
import { checksum, stableStringify } from './hash'

const big = (n: number) => ({
  items: Array.from({ length: n }, (_, i) => ({ id: `s${i}`, title: `T${i}`, url: `https://e${i}.example` })),
  gone: [],
})

describe('chunking', () => {
  it('every item stays under 8 KB, including quote-heavy and multi-byte text', () => {
    const text = JSON.stringify({ a: '"\\'.repeat(9000), b: '日本語🌙'.repeat(3000) })
    const parts = splitText(text, LIMITS.chunk)
    expect(parts.join('')).toBe(text)
    parts.forEach((p, i) => expect(itemBytes(chunkKey('css', i), p)).toBeLessThanOrEqual(LIMITS.item))
  })
  it('round-trips through write and read, and splits big sections', () => {
    const value = { customCss: 'a{color:red}\n'.repeat(1200) }
    const w = buildWrite(undefined, [], [{ id: 'css', value, at: 5 }], 'dev', 9)
    expect(w.written).toEqual(['css'])
    expect(w.manifest.sections.css?.n).toBeGreaterThan(1)
    const view = readRemote(structuredClone(w.set))
    expect(view.status).toBe('ok')
    expect(view.values.css).toEqual(value)
  })
  it('empty and unicode values survive', () => {
    const value = { t: '🌙 "q" \\  ' }
    const w = buildWrite(undefined, [], [{ id: 'look', value, at: 1 }], 'd', 1)
    expect(readRemote(w.set).values.look).toEqual(value)
  })
  it('stable text and checksum do not depend on key order', () => {
    expect(stableStringify({ b: 1, a: { d: 1, c: 2 } })).toBe(stableStringify({ a: { c: 2, d: 1 }, b: 1 }))
    expect(checksum('a')).not.toBe(checksum('b'))
  })
})

describe('overflow', () => {
  it('drops the lowest-priority sections that do not fit and reports them', () => {
    const css = { customCss: 'x'.repeat(40_000) }
    const widgets = { v: 'w'.repeat(40_000) }
    const custom = { v: 'c'.repeat(40_000) }
    const w = buildWrite(
      undefined,
      [],
      [
        { id: 'css', value: css, at: 1 },
        { id: 'widgets', value: widgets, at: 1 },
        { id: 'custom', value: custom, at: 1 },
        { id: 'look', value: { a: 1 }, at: 1 },
      ],
      'd',
      1,
    )
    expect(w.written).toEqual(['look', 'widgets'])
    expect(w.skipped.map((s) => s.id)).toEqual(['custom', 'css'])
    expect(w.usedBytes).toBeLessThanOrEqual(LIMITS.budget)
    expect(w.usedBytes).toBeLessThan(LIMITS.total)
    expect(w.manifest.sections.css).toBeUndefined()
  })
  it('removes the stale remote copy of a section that no longer fits, and stale trailing chunks', () => {
    const first = buildWrite(undefined, [], [{ id: 'css', value: { customCss: 'x'.repeat(16_000) }, at: 1 }], 'd', 1)
    const keys = Object.keys(first.set)
    const second = buildWrite(first.manifest, keys, [{ id: 'css', value: { customCss: 'x' }, at: 2 }], 'd', 2)
    expect(second.remove.length).toBeGreaterThan(0)
    expect(second.remove.every((k) => k.startsWith(KEY_PREFIX) && k !== MANIFEST_KEY)).toBe(true)
  })
  it('a section over the chunk cap is skipped as too-big', () => {
    const w = buildWrite(undefined, [], [{ id: 'css', value: { v: 'z'.repeat(LIMITS.chunk * (LIMITS.maxChunks + 1)) }, at: 1 }], 'd', 1)
    expect(w.skipped[0]).toMatchObject({ id: 'css', reason: 'too-big' })
  })
  it('a default workspace is far below the budget', () => {
    const ex = extractSections(createWorkspace(0), [])
    const total = SECTION_IDS.reduce((n, id) => n + encodeSection(id, ex[id]).bytes, 0)
    expect(total).toBeLessThan(5_000)
  })
  it('60 shortcuts fit in one section under the budget', () => {
    expect(encodeSection('shortcuts', big(60)).bytes).toBeLessThan(LIMITS.budget / 2)
  })
})

describe('hostile payloads', () => {
  it('rejects bad manifests', () => {
    for (const m of [
      null,
      'x',
      1,
      [],
      {},
      { v: 1 },
      { v: 'a', ws: 1 },
      { v: 1, ws: 1, dev: 'd', at: 1, sections: 5 },
      { v: 0, ws: 1, dev: 'd', at: 1, sections: {} },
    ]) {
      expect(parseManifest(m).ok).toBe(false)
    }
  })
  it('ignores bad section metadata and unknown sections', () => {
    const r = parseManifest({
      v: SYNC_FORMAT,
      ws: 1,
      dev: 'd',
      at: 1,
      sections: {
        look: { at: -1, dev: 'x', sum: 'zz', n: 1, b: 1 },
        css: { at: 1, dev: 'x', sum: 'ab', n: 9999, b: 1 },
        evil: { at: 1, dev: 'x', sum: 'ab', n: 1, b: 1 },
      },
    })
    expect(r.ok && Object.keys(r.manifest.sections)).toEqual([])
  })
  it('refuses a newer schema and a newer format', () => {
    expect(parseManifest({ v: SYNC_FORMAT + 1, ws: 1, dev: 'd', at: 1, sections: {} })).toEqual({ ok: false, reason: 'newer-format' })
    expect(parseManifest({ v: SYNC_FORMAT, ws: 999, dev: 'd', at: 1, sections: {} })).toEqual({ ok: false, reason: 'newer-app' })
  })
  it('treats checksum mismatch, missing chunks and non-string chunks as torn, never as data', () => {
    const w = buildWrite(undefined, [], [{ id: 'look', value: { accent: 'tide' }, at: 1 }], 'd', 1)
    for (const bad of ['{"accent":"dune"}', undefined, 42, { x: 1 }]) {
      const items = { ...structuredClone(w.set), [chunkKey('look', 0)]: bad }
      const v = readRemote(items)
      expect(v.torn).toEqual(['look'])
      expect(v.values.look).toBeUndefined()
    }
  })
  it('sections that are valid text but not an object are unreadable', () => {
    const w = buildWrite(undefined, [], [{ id: 'look', value: {}, at: 1 }], 'd', 1)
    const text = '[1,2]'
    const m = structuredClone(w.manifest)
    m.sections.look = { ...m.sections.look!, sum: checksum(text), n: 1 }
    const v = readRemote({ [MANIFEST_KEY]: m, [chunkKey('look', 0)]: text })
    expect(v.unreadable).toEqual(['look'])
  })
  it('wrong types, prototype pollution and unsafe URLs never reach the workspace', () => {
    const ws = createWorkspace(0)
    const next = applySections(ws, {
      look: {
        accent: 'rm -rf',
        blur: 'NaN',
        hour12: 'yes',
        __proto__: { polluted: 1 },
        constructor: { x: 1 },
        backgroundId: 'custom',
        notifyPrefs: 5,
      },
      controls: { dock: { position: 'sky' }, idle: { minutes: 1e12 } },
      shortcuts: {
        items: [
          { id: 'x', title: 't', url: 'javascript:alert(1)' },
          { id: 'y', title: 'ok', url: 'https://ok.example' },
          5,
          null,
          { id: '', title: '', url: '' },
        ],
        gone: 'no',
      },
      widgets: {
        enabled: ['tasks', 'nope', 3],
        screens: 'bad',
        focusPrefs: { durations: { focus: 'a' }, status: 'running', endsAt: 1 },
        countdown: { label: 'x'.repeat(500), evil: 1 },
      },
      custom: { customWidgets: [{ not: 'a widget' }] },
      css: { customCss: '@import url(https://evil.example/x.css); body{background:url(https://evil.example/a.png)}' },
    })
    expect(next.accent).toBe(ws.accent)
    expect(next.blur).toBe(ws.blur)
    expect(next.hour12).toBe(ws.hour12)
    expect(next.backgroundId).toBe(ws.backgroundId)
    expect(next.dock).toEqual(ws.dock)
    expect(next.idle.minutes).toBeLessThan(1e6)
    expect(next.shortcuts.map((s) => s.id)).toEqual(['y'])
    expect(next.enabled).toEqual(['tasks'])
    expect(next.focus.status).toBe('idle')
    expect(next.focus.endsAt).toBeUndefined()
    expect(next.customWidgets).toEqual([])
    expect(next.customCss).not.toContain('evil.example')
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    expect(Object.keys(next)).not.toContain('polluted')
  })
  it('only touches whitelisted fields: tasks, notes, timer and unknown keys are never taken', () => {
    const ws = createWorkspace(0)
    const next = applySections(ws, { look: { note: 'pwned', tasks: [], focus: { status: 'running' }, weather: { place: {} }, extra: 1 } })
    expect(next.note).toBe(ws.note)
    expect(next.tasks).toEqual(ws.tasks)
    expect(next.weather).toEqual(ws.weather)
    expect(Object.keys(next)).not.toContain('extra')
  })
  it('readShortcutsValue caps and de-duplicates', () => {
    const v = readShortcutsValue({
      items: [...big(200).items, ...big(5).items],
      gone: Array.from({ length: 500 }, (_, i) => ({ id: `g${i}`, at: 1 })),
    })
    expect(v.items.length).toBe(60)
    expect(new Set(v.items.map((s) => s.id)).size).toBe(60)
    expect(v.gone.length).toBeLessThanOrEqual(200)
  })
  it('keeps shortcut folders in sync and retains device-local uploaded icons', () => {
    const ws = createWorkspace(0)
    ws.shortcuts = [{ id: 'local', title: 'Docs', url: 'https://docs.example', folder: 'Work', customIcon: 'data:image/webp;base64,AA==' }]
    const next = applySections(ws, {
      shortcuts: { items: [{ id: 'local', title: 'Docs', url: 'https://docs.example', folder: 'Reading' }], gone: [] },
    })
    expect(next.shortcuts[0].folder).toBe('Reading')
    expect(next.shortcuts[0].customIcon).toBe(ws.shortcuts[0].customIcon)
  })
})
