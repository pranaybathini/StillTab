import { describe, expect, it } from 'vitest'
import { parseBackup } from './backup'
import {
  addSnapshot,
  describeSnapshot,
  readSnapshots,
  snapshotLabel,
  snapshotAsBackup,
  SNAPSHOT_MAX,
  SNAPSHOT_MIN_GAP_MS,
} from './snapshots'
import { createWorkspace, WORKSPACE_VERSION } from './workspace'

describe('addSnapshot', () => {
  it('adds the first one', () => expect(addSnapshot([], 'a', 1)).toEqual([{ at: 1, value: 'a', reason: 'auto' }]))
  it('records the reason and relabels an identical newest copy', () => {
    const l = addSnapshot([], 'a', 0)
    expect(addSnapshot(l, 'a', 1, true, { reason: 'reset' })[0].reason).toBe('reset')
    expect(addSnapshot([], 'a', 0, true, { reason: 'import' })[0].reason).toBe('import')
  })
  it('stores an identical value again when it carries profiles', () => {
    const l = addSnapshot([], 'a', 0)
    const p = { index: '{}', blobs: {} }
    const r = addSnapshot(l, 'a', 1, true, { reason: 'reset', profiles: p })
    expect(r).toHaveLength(2)
    expect(r[0].profiles).toEqual(p)
  })
  it('waits for the minimum gap', () => {
    const l = addSnapshot([], 'a', 0)
    expect(addSnapshot(l, 'b', SNAPSHOT_MIN_GAP_MS - 1)).toBe(l)
    expect(addSnapshot(l, 'b', SNAPSHOT_MIN_GAP_MS)[0].value).toBe('b')
  })
  it('force ignores the gap', () => expect(addSnapshot(addSnapshot([], 'a', 0), 'b', 1, true)).toHaveLength(2))
  it('never stores the same value twice in a row, even when forced', () => {
    const l = addSnapshot([], 'a', 0)
    expect(addSnapshot(l, 'a', 1e9, true)).toBe(l)
  })
  it('keeps only the newest few', () => {
    let l = addSnapshot([], '0', 0)
    for (let i = 1; i < 20; i++) l = addSnapshot(l, String(i), i * SNAPSHOT_MIN_GAP_MS)
    expect(l).toHaveLength(SNAPSHOT_MAX)
    expect(l[0].value).toBe('19')
  })
})

describe('readSnapshots', () => {
  it('survives garbage', () => {
    expect(readSnapshots(null)).toEqual([])
    expect(readSnapshots('{x')).toEqual([])
    expect(readSnapshots([{ at: 1, value: 'a' }, { at: 'x' }, null])).toEqual([{ at: 1, value: 'a' }])
  })
})

describe('snapshotAsBackup', () => {
  it('turns a persisted string into something parseBackup restores', () => {
    const w = { ...createWorkspace(0), name: 'Ada' }
    const text = snapshotAsBackup({ at: 0, value: JSON.stringify({ state: w, version: WORKSPACE_VERSION }) })!
    const r = parseBackup(text, createWorkspace(0))
    expect(r.ok && r.workspace.name).toBe('Ada')
  })
  it('returns null for unreadable snapshots', () => {
    expect(snapshotAsBackup({ at: 0, value: 'nope' })).toBeNull()
    expect(snapshotAsBackup({ at: 0, value: '{"state":1}' })).toBeNull()
  })
})

describe('snapshot metadata', () => {
  it('keeps reason and profiles through a storage round trip, dropping junk', () => {
    const p = { index: '{"profiles":[{},{}]}', blobs: { a: 'x', b: 5 } }
    const l = readSnapshots(
      JSON.stringify([
        { at: 1, value: 'v', reason: 'reset', profiles: p },
        { at: 2, value: 'w', reason: 'bogus', profiles: 3 },
      ]),
    )
    expect(l[0].reason).toBe('reset')
    expect(l[0].profiles).toEqual({ index: p.index, blobs: { a: 'x' } })
    expect(l[1].reason).toBeUndefined()
    expect(l[1].profiles).toBeUndefined()
  })
  it('labels and counts', () => {
    expect(snapshotLabel({ at: 0, value: '' })).toBe('Automatic')
    expect(snapshotLabel({ at: 0, value: '', reason: 'reset' })).toBe('Before reset')
    const value = JSON.stringify({ state: { tasks: [1, 2], shortcuts: [1] }, version: 1 })
    expect(describeSnapshot({ at: 0, value })).toEqual({ tasks: 2, shortcuts: 1 })
    expect(describeSnapshot({ at: 0, value, profiles: { index: '{"profiles":[1,2,3]}', blobs: {} } })?.profiles).toBe(3)
    expect(describeSnapshot({ at: 0, value: 'nope' })).toBeNull()
  })
})
