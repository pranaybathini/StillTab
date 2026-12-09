import { describe, expect, it } from 'vitest'
import { keepHigherVersion, mergeStoredWorkspace } from './mergeStored'

const wrap = (state: Record<string, unknown>, version = 3) => JSON.stringify({ state, version })
const stateOf = (json: string) => JSON.parse(json).state
const t = (id: string, title = id, done = false) => ({ id, title, done })

describe('mergeStoredWorkspace (base = what this page last saw, ours = what it wants to save, theirs = what is stored now)', () => {
  it('keeps a task added in each of two tabs', () => {
    const base = wrap({ tasks: [t('a')] })
    const merged = stateOf(mergeStoredWorkspace(base, wrap({ tasks: [t('a'), t('ours')] }), wrap({ tasks: [t('a'), t('theirs')] })))
    expect(merged.tasks.map((x: { id: string }) => x.id).sort()).toEqual(['a', 'ours', 'theirs'])
  })

  it('takes their change to a field this page did not touch, and keeps ours for the one it did', () => {
    const base = wrap({ tasks: [], theme: 'light', unit: 'c' })
    const merged = stateOf(
      mergeStoredWorkspace(base, wrap({ tasks: [], theme: 'dark', unit: 'c' }), wrap({ tasks: [], theme: 'light', unit: 'f' })),
    )
    expect(merged).toEqual({ tasks: [], theme: 'dark', unit: 'f' })
  })

  it('honours our deletion and our edit alongside their addition', () => {
    const base = wrap({ tasks: [t('a'), t('b')] })
    const ours = wrap({ tasks: [t('b', 'b edited')] }) // deleted a, edited b
    const theirs = wrap({ tasks: [t('a'), t('b'), t('c')] }) // added c
    const merged = stateOf(mergeStoredWorkspace(base, ours, theirs))
    expect(merged.tasks).toEqual([t('b', 'b edited'), t('c')])
  })

  it('does not bring back something they deleted that we did not touch', () => {
    const base = wrap({ tasks: [t('a'), t('b')] })
    const merged = stateOf(mergeStoredWorkspace(base, wrap({ tasks: [t('a'), t('b'), t('n')] }), wrap({ tasks: [t('b')] })))
    expect(merged.tasks.map((x: { id: string }) => x.id)).toEqual(['b', 'n'])
  })

  it('when both changed the same non-list field, ours wins', () => {
    const base = wrap({ focus: { m: 25 } })
    expect(stateOf(mergeStoredWorkspace(base, wrap({ focus: { m: 30 } }), wrap({ focus: { m: 45 } })))).toEqual({ focus: { m: 30 } })
  })

  it('merges different fields of the same object, so neither tab loses its change', () => {
    const base = wrap({ weather: { unit: 'c', place: 'Kolkata', data: 1 } })
    const ours = wrap({ weather: { unit: 'c', place: 'Tokyo', data: 1 } }) // this tab chose a city
    const theirs = wrap({ weather: { unit: 'f', place: 'Kolkata', data: 2 } }) // another tab changed the unit and refreshed
    expect(stateOf(mergeStoredWorkspace(base, ours, theirs)).weather).toEqual({ unit: 'f', place: 'Tokyo', data: 2 })
  })

  it('merges nested objects and lists, and ours wins only on the very same value', () => {
    const base = wrap({ widgetData: { a: { n: 1, tasks: [t('x')] }, b: 1 } })
    const ours = wrap({ widgetData: { a: { n: 2, tasks: [t('x'), t('mine')] }, b: 1 } })
    const theirs = wrap({ widgetData: { a: { n: 3, tasks: [t('x'), t('theirs')] }, b: 9 } })
    expect(stateOf(mergeStoredWorkspace(base, ours, theirs)).widgetData).toEqual({
      a: { n: 2, tasks: [t('x'), t('theirs'), t('mine')] },
      b: 9,
    })
  })

  it('treats a field that only one side removed as removed', () => {
    const base = wrap({ obj: { keep: 1, drop: 2 } })
    expect(stateOf(mergeStoredWorkspace(base, wrap({ obj: { keep: 1 } }), wrap({ obj: { keep: 5, drop: 2 } }))).obj).toEqual({ keep: 5 })
  })

  it('falls back to ours when nothing can be compared (no base, damaged JSON, different versions)', () => {
    const ours = wrap({ tasks: [t('x')] })
    expect(mergeStoredWorkspace(null, ours, wrap({ tasks: [t('y')] }))).toBe(ours)
    expect(mergeStoredWorkspace(wrap({}), ours, '{not json')).toBe(ours)
    expect(mergeStoredWorkspace(wrap({}, 2), ours, wrap({ tasks: [t('y')] }, 4))).toBe(ours)
  })
})

describe('keepHigherVersion (ST-14: an older build must not re-stamp data written by a newer one)', () => {
  const next = wrap({ tasks: [t('a')] }, 3)
  it('keeps the newer stored schema version and leaves the data alone', () => {
    const out = JSON.parse(keepHigherVersion(wrap({ extra: 1 }, 99), next))
    expect(out.version).toBe(99)
    expect(out.state).toEqual({ tasks: [t('a')] })
  })
  it('changes nothing when the stored version is the same, lower, missing or unreadable', () => {
    expect(keepHigherVersion(wrap({}, 3), next)).toBe(next)
    expect(keepHigherVersion(wrap({}, 2), next)).toBe(next)
    expect(keepHigherVersion(null, next)).toBe(next)
    expect(keepHigherVersion('{not json', next)).toBe(next)
    expect(keepHigherVersion(JSON.stringify({ state: {} }), next)).toBe(next)
  })
})
