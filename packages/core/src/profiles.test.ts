import { describe, expect, it } from 'vitest'
import {
  addProfile,
  cleanProfileName,
  defaultProfileIndex,
  MAX_PROFILE_NAME,
  MAX_PROFILES,
  parseWorkspaceBlob,
  planFullReset,
  planProfileRestore,
  profileKey,
  PROFILES_KEY,
  removeProfile,
  renameProfile,
  repairProfileIndex,
  serializeWorkspace,
  switchProfile,
  type ProfileIndex,
  type ProfileIO,
} from './profiles'
import { createWorkspace } from './workspace'

const NOW = 1_000
const idx = (): ProfileIndex => ({
  activeId: 'a',
  profiles: [
    { id: 'a', name: 'Work', createdAt: 1 },
    { id: 'b', name: 'Home', createdAt: 2 },
  ],
})
const ok = <T extends { ok: boolean }>(r: T) => {
  if (!r.ok) throw new Error('expected ok')
  return (r as unknown as { index: ProfileIndex }).index
}

describe('names', () => {
  it('trims and enforces 1..24', () => {
    expect(cleanProfileName('  Study ')).toBe('Study')
    expect(cleanProfileName('   ')).toBeNull()
    expect(cleanProfileName('x'.repeat(MAX_PROFILE_NAME))).not.toBeNull()
    expect(cleanProfileName('x'.repeat(MAX_PROFILE_NAME + 1))).toBeNull()
    expect(cleanProfileName(5)).toBeNull()
  })
})

describe('add / rename / remove', () => {
  it('adds without switching', () => {
    const i = ok(addProfile(idx(), ' Study ', 'c', NOW))
    expect(i.profiles.map((p) => p.name)).toEqual(['Work', 'Home', 'Study'])
    expect(i.activeId).toBe('a')
  })
  it('rejects bad names, duplicate ids and the 9th profile', () => {
    expect(addProfile(idx(), '', 'c', NOW)).toEqual({ ok: false, error: 'name' })
    expect(addProfile(idx(), 'X', 'a', NOW).ok).toBe(false)
    let i = idx()
    for (let n = 2; n < MAX_PROFILES; n++) i = ok(addProfile(i, `P${n}`, `id${n}`, NOW))
    expect(i.profiles).toHaveLength(MAX_PROFILES)
    expect(addProfile(i, 'Nine', 'z', NOW)).toEqual({ ok: false, error: 'limit' })
  })
  it('renames', () => {
    expect(ok(renameProfile(idx(), 'b', ' Life ')).profiles[1].name).toBe('Life')
    expect(renameProfile(idx(), 'zz', 'x')).toEqual({ ok: false, error: 'missing' })
    expect(renameProfile(idx(), 'b', ' ')).toEqual({ ok: false, error: 'name' })
  })
  it('cannot delete the active or the last profile', () => {
    expect(removeProfile(idx(), 'a')).toEqual({ ok: false, error: 'active' })
    expect(removeProfile(idx(), 'zz')).toEqual({ ok: false, error: 'missing' })
    expect(ok(removeProfile(idx(), 'b')).profiles.map((p) => p.id)).toEqual(['a'])
    expect(removeProfile(defaultProfileIndex('only', NOW), 'only')).toEqual({ ok: false, error: 'last' })
  })
})

describe('repairProfileIndex', () => {
  const fresh = () => 'new-id'
  it('returns a default for junk', () => {
    for (const bad of [null, undefined, 'nope', '{', 42, [], {}, { profiles: [] }, { profiles: 'x' }]) {
      const r = repairProfileIndex(bad, NOW, fresh)
      expect(r).toEqual({ activeId: 'new-id', profiles: [{ id: 'new-id', name: 'Main', createdAt: NOW }] })
    }
  })
  it('accepts a JSON string and a valid object unchanged', () => {
    expect(repairProfileIndex(JSON.stringify(idx()), NOW, fresh)).toEqual(idx())
  })
  it('drops bad and duplicate entries, trims names, fixes activeId', () => {
    const r = repairProfileIndex(
      {
        activeId: 'gone',
        profiles: [null, { id: 3 }, { id: 'a', name: '  Work ', createdAt: 5 }, { id: 'a', name: 'dup' }, { id: 'b', name: '' }],
      },
      NOW,
      fresh,
    )
    expect(r.profiles).toEqual([
      { id: 'a', name: 'Work', createdAt: 5 },
      { id: 'b', name: 'Profile 2', createdAt: NOW },
    ])
    expect(r.activeId).toBe('a')
  })
  it('caps the count and shortens over-long names', () => {
    const many = Array.from({ length: 12 }, (_, n) => ({ id: `i${n}`, name: 'y'.repeat(40), createdAt: n }))
    const r = repairProfileIndex({ activeId: 'i11', profiles: many }, NOW, fresh)
    expect(r.profiles).toHaveLength(MAX_PROFILES)
    expect(r.profiles[0].name).toHaveLength(MAX_PROFILE_NAME)
    expect(r.activeId).toBe('i0')
  })
})

describe('workspace blobs', () => {
  it('round-trips', () => {
    const w = { ...createWorkspace(NOW), name: 'Ada', accent: 'tide' as const }
    const back = parseWorkspaceBlob(serializeWorkspace(w), NOW)
    expect(back.name).toBe('Ada')
    expect(back.tasks).toEqual(w.tasks)
  })
  it('missing, corrupt or wrong-shaped blobs fall back to defaults', () => {
    const d = createWorkspace(NOW)
    expect(parseWorkspaceBlob(null, NOW)).toEqual(d)
    expect(parseWorkspaceBlob('{oops', NOW)).toEqual(d)
    expect(parseWorkspaceBlob('{"state":5}', NOW)).toEqual(d)
  })
  it('keeps valid fields and repairs bad ones', () => {
    const w = parseWorkspaceBlob(JSON.stringify({ state: { name: 'Bo', blur: 'lots' }, version: 3 }), NOW)
    expect(w.name).toBe('Bo')
    expect(w.blur).toBe(createWorkspace(NOW).blur)
  })
})

const fakeIO = (store: Record<string, string> = {}, failKey?: string) => {
  const log: string[] = []
  const io: ProfileIO = {
    read: async (k) => store[k] ?? null,
    write: async (k, v) => {
      log.push(`write ${k}`)
      if (k === failKey) return false
      store[k] = v
      return true
    },
  }
  return { io, log, store }
}

describe('switchProfile', () => {
  const live = { ...createWorkspace(NOW), name: 'Live A' }

  it('parks the outgoing copy before replacing, then records the index', async () => {
    const { io, log, store } = fakeIO({ [profileKey('b')]: serializeWorkspace({ ...createWorkspace(NOW), name: 'B data' }) })
    const r = await switchProfile(io, idx(), 'b', live, (w) => log.push(`apply ${w.name}`), NOW)
    expect(log).toEqual([`write ${profileKey('a')}`, 'apply B data', `write ${PROFILES_KEY}`])
    expect(parseWorkspaceBlob(store[profileKey('a')], NOW).name).toBe('Live A')
    expect(ok(r).activeId).toBe('b')
    expect(JSON.parse(store[PROFILES_KEY]).activeId).toBe('b')
  })
  it('aborts without touching the live workspace if parking fails', async () => {
    const { io, log } = fakeIO({}, profileKey('a'))
    const r = await switchProfile(io, idx(), 'b', live, () => log.push('apply'), NOW)
    expect(r).toEqual({ ok: false, error: 'write' })
    expect(log).not.toContain('apply')
  })
  it('a missing target blob gives defaults', async () => {
    const { io } = fakeIO()
    let got = ''
    await switchProfile(io, idx(), 'b', live, (w) => (got = w.name), NOW)
    expect(got).toBe(createWorkspace(NOW).name)
  })
  it('is a no-op for the active profile and refuses unknown ids', async () => {
    const { io, log } = fakeIO()
    expect(ok(await switchProfile(io, idx(), 'a', live, () => log.push('apply'), NOW)).activeId).toBe('a')
    expect(await switchProfile(io, idx(), 'zz', live, () => log.push('apply'), NOW)).toEqual({ ok: false, error: 'missing' })
    expect(log).toEqual([])
  })
  it('switching there and back restores each profile exactly', async () => {
    const { io, store } = fakeIO()
    let liveW = { ...createWorkspace(NOW), name: 'A' }
    let i = idx()
    i = ok(await switchProfile(io, i, 'b', liveW, (w) => (liveW = w), NOW))
    liveW = { ...liveW, name: 'B edited' }
    i = ok(await switchProfile(io, i, 'a', liveW, (w) => (liveW = w), NOW))
    expect(liveW.name).toBe('A')
    expect(parseWorkspaceBlob(store[profileKey('b')], NOW).name).toBe('B edited')
    expect(i.activeId).toBe('a')
  })
})

describe('planFullReset', () => {
  it('leaves one fresh Main and removes every parked profile', () => {
    const index = {
      activeId: 'b',
      profiles: [
        { id: 'a', name: 'Work', createdAt: 1 },
        { id: 'b', name: 'Home', createdAt: 2 },
      ],
    }
    const r = planFullReset(index, 9)
    expect(r.index).toEqual({ activeId: 'main', profiles: [{ id: 'main', name: 'Main', createdAt: 9 }] })
    expect(r.removeKeys).toEqual([profileKey('a'), profileKey('b')])
  })
})

describe('planProfileRestore', () => {
  const saved = {
    index: JSON.stringify({
      activeId: 'a',
      profiles: [
        { id: 'a', name: 'Work', createdAt: 1 },
        { id: 'b', name: 'Home', createdAt: 2 },
      ],
    }),
    blobs: { b: 'BLOB-B', a: 'stale' },
  }
  it('brings back the index and parked profiles, not the active one', () => {
    const r = planProfileRestore({ activeId: 'main', profiles: [{ id: 'main', name: 'Main', createdAt: 0 }] }, saved, 5)
    expect(r.index.profiles.map((p) => p.id)).toEqual(['a', 'b'])
    expect(r.writes).toEqual([[profileKey('b'), 'BLOB-B']])
    expect(r.removeKeys).toEqual([profileKey('main')])
  })
  it('survives a damaged index', () => {
    expect(planProfileRestore(undefined, { index: 'x', blobs: {} }, 5).index.profiles).toHaveLength(1)
  })
})
