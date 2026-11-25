import { describe, expect, it } from 'vitest'
import { sanitizeWorkspace } from './schema'
import { createWorkspace, mergeWorkspace } from './workspace'

const d = createWorkspace(0)
const clean = (stored: unknown) => sanitizeWorkspace(stored, d)

describe('sanitizeWorkspace: bad saved data never breaks the page', () => {
  it.each([null, undefined, 'garbage', 42, [], true])('falls back to defaults for %j', (v) => expect(clean(v)).toEqual(d))

  it('keeps valid data untouched', () => {
    const saved = { ...d, name: 'Ada', accent: 'tide' as const, enabled: ['notes' as const] }
    expect(clean(saved)).toMatchObject({ name: 'Ada', accent: 'tide', enabled: ['notes'] })
  })

  it('replaces a field of the wrong type with its default and keeps the rest', () => {
    const out = clean({ name: 'Ada', enabled: 'tasks', shortcuts: null, tasks: 5, pinned: null, focus: null, weather: 3 })
    expect(out.name).toBe('Ada')
    expect(out.enabled).toEqual(d.enabled)
    expect(out.shortcuts).toEqual(d.shortcuts)
    expect(out.tasks).toEqual(d.tasks)
    expect(out.pinned).toEqual(d.pinned)
    expect(out.focus).toEqual(d.focus)
    expect(out.weather).toEqual(d.weather)
  })

  it('drops unknown widget ids and duplicates', () => {
    const out = clean({ enabled: ['tasks', 'nope', 'tasks'], pinned: { left: ['nope', 'focus'], right: 7 } })
    expect(out.enabled).toEqual(['tasks'])
    expect(out.pinned).toEqual({ left: ['focus'], right: [] })
  })

  it('drops list items that do not fit but keeps the ones that do', () => {
    const out = clean({
      shortcuts: [{ id: 'a', title: 'A', url: 'https://a.com' }, { id: 5 }, null],
      tasks: [{ id: 't', title: 'T', done: true, createdAt: 1 }, 'x'],
    })
    expect(out.shortcuts).toEqual([{ id: 'a', title: 'A', url: 'https://a.com' }])
    expect(out.tasks).toHaveLength(1)
  })

  it('rejects out-of-set enum values and non-finite numbers', () => {
    const out = clean({ accent: 'neon', layout: 3, blur: Number.NaN, readability: Infinity })
    expect(out).toMatchObject({ accent: d.accent, layout: d.layout, blur: d.blur, readability: d.readability })
  })

  it('a running timer without an end time cannot be resumed, so it goes idle', () => {
    expect(clean({ focus: { ...d.focus, status: 'running' } }).focus.status).toBe('idle')
    expect(clean({ focus: { ...d.focus, status: 'paused' } }).focus.status).toBe('idle')
    expect(clean({ focus: { ...d.focus, status: 'running', endsAt: 5 } }).focus.status).toBe('running')
  })

  it('a pending location request does not survive, a denied one does', () => {
    expect(clean({ weather: { unit: 'f', locate: 'pending' } }).weather).toMatchObject({ unit: 'f', locate: 'idle' })
    expect(clean({ weather: { unit: 'c', locate: 'denied' } }).weather.locate).toBe('denied')
  })

  it('drops a malformed cached forecast so it is refetched', () => {
    expect(clean({ weather: { unit: 'c', locate: 'idle', data: { temp: 'hot' } } }).weather.data).toBeUndefined()
  })

  it('keeps unknown fields written by a newer build', () => {
    expect(clean({ futureThing: { a: 1 } })).toMatchObject({ futureThing: { a: 1 } })
  })

  it('mergeWorkspace uses the same rules', () => {
    expect(mergeWorkspace({ focus: { volume: 0.2 } }, d).focus.volume).toBe(0.2)
    expect(mergeWorkspace('nope', d)).toEqual(d)
  })
})

describe('breathing sound settings', () => {
  it('are off by default', () => expect(clean({}).breathe).toEqual({ sound: 'off', volume: 0.5 }))
  it('keep a valid choice', () =>
    expect(clean({ breathe: { sound: 'both', volume: 0.8 } }).breathe).toEqual({ sound: 'both', volume: 0.8 }))
  it('fall back safely on bad values', () => {
    expect(clean({ breathe: { sound: 'loud', volume: 9 } }).breathe).toEqual({ sound: 'off', volume: 0.5 })
    expect(clean({ breathe: 'x' }).breathe).toEqual({ sound: 'off', volume: 0.5 })
  })
})

describe('shortcut links', () => {
  it('drops shortcuts whose link is not http(s)', () => {
    const d = createWorkspace()
    const bad = ['javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', 'chrome://settings']
    const ws = sanitizeWorkspace(
      {
        ...d,
        shortcuts: [{ id: 'ok', title: 'Ok', url: 'https://example.com/' }, ...bad.map((url, i) => ({ id: `b${i}`, title: 'x', url }))],
      },
      d,
    )
    expect(ws.shortcuts.map((s) => s.id)).toEqual(['ok'])
  })
})
