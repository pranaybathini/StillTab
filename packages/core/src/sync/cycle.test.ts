import { describe, expect, it } from 'vitest'
import { createWorkspace } from '../workspace'
import { enableSync, disableSync, probeRemote, syncCycle, type CycleResult } from './cycle'
import { makeCloud, makeDevice, type Device } from './harness'
import { MANIFEST_KEY, SYNC_FORMAT } from './chunks'
import { KEY_PREFIX } from './chunks'

const ok = (r: CycleResult) => {
  expect(r.kind).toBe('ok')
  return r as Extract<CycleResult, { kind: 'ok' }>
}
const settle = async (...ds: Device[]) => {
  for (let i = 0; i < 4; i++) for (const d of ds) await syncCycle(d.io)
}

describe('two devices', () => {
  it('syncs a setting from one device to the other, with a snapshot first', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    const b = makeDevice(cloud, 'dev-b')
    await enableSync(a.io, 'this')
    await enableSync(b.io, 'synced')
    a.clock.now += 5000
    a.ws = { ...a.ws, accent: 'tide', hour12: true }
    const r = ok(await syncCycle(a.io))
    expect(r.pushed).toEqual(['look'])
    b.snapshots = 0
    ok(await syncCycle(b.io))
    expect(b.ws.accent).toBe('tide')
    expect(b.ws.hour12).toBe(true)
    expect(b.snapshots).toBe(1)
  })

  it('does not echo: after a pull or push a second cycle writes nothing and applies nothing', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    const b = makeDevice(cloud, 'dev-b')
    await enableSync(a.io, 'this')
    await enableSync(b.io, 'synced')
    a.ws = { ...a.ws, blur: 12, dock: { ...a.ws.dock, autoHide: !a.ws.dock.autoHide } }
    await syncCycle(a.io)
    await syncCycle(b.io)
    const writes = cloud.writes
    const applied = [a.applied, b.applied]
    await settle(a, b)
    await settle(a, b)
    expect(cloud.writes).toBe(writes)
    expect([a.applied, b.applied]).toEqual(applied)
  })

  it('stays quiet even when the receiving side sanitises the value differently', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    const b = makeDevice(cloud, 'dev-b')
    await enableSync(a.io, 'this')
    await enableSync(b.io, 'synced')
    // A holds a value B's validation will change (an unknown accent can never be applied).
    a.ws = { ...a.ws, accent: 'neon' as never }
    await syncCycle(a.io)
    await syncCycle(b.io)
    const writes = cloud.writes
    await settle(a, b)
    expect(cloud.writes).toBe(writes)
  })

  it('last writer wins per section, and unrelated sections both survive', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    const b = makeDevice(cloud, 'dev-b')
    await enableSync(a.io, 'this')
    await enableSync(b.io, 'synced')
    a.clock.now = 2_000_000
    b.clock.now = 2_000_100
    a.ws = { ...a.ws, accent: 'dune', blur: 4 } // look
    b.ws = { ...b.ws, accent: 'heather', hotCorners: { ...b.ws.hotCorners, topLeft: 'studio' } } // look + controls
    // Make the edit times explicit: B edited look later.
    a.state.dirty = { look: 2_000_000 }
    b.state.dirty = { look: 2_000_100, controls: 2_000_100 }
    const first = ok(await syncCycle(a.io))
    expect(first.pushed).toEqual(['look'])
    const second = ok(await syncCycle(b.io))
    expect(second.conflicts).toEqual(['look'])
    await settle(a, b)
    expect(a.ws.accent).toBe('heather')
    expect(b.ws.accent).toBe('heather')
    expect(a.ws.hotCorners.topLeft).toBe('studio')
  })

  it('an offline edit that is older than the remote one loses; a newer one wins', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    const b = makeDevice(cloud, 'dev-b')
    await enableSync(a.io, 'this')
    await enableSync(b.io, 'synced')
    a.clock.now = 3_000_000
    a.ws = { ...a.ws, accent: 'mist' }
    await syncCycle(a.io)
    b.ws = { ...b.ws, accent: 'dune' }
    b.state.dirty = { look: 2_999_000 } // edited before A's change landed
    await syncCycle(b.io)
    expect(b.ws.accent).toBe('mist')
  })

  it('ties are broken the same way on both devices', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    const b = makeDevice(cloud, 'dev-b')
    await enableSync(a.io, 'this')
    await enableSync(b.io, 'synced')
    a.ws = { ...a.ws, accent: 'dune' }
    b.ws = { ...b.ws, accent: 'heather' }
    a.state.dirty = { look: 9_000_000 }
    b.state.dirty = { look: 9_000_000 }
    await settle(a, b)
    expect(a.ws.accent).toBe(b.ws.accent)
    expect(a.ws.accent).toBe('heather') // larger device id (dev-b) wins
  })

  it('adding on one device and deleting on another both survive; deleted tiles are not resurrected', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    const b = makeDevice(cloud, 'dev-b')
    await enableSync(a.io, 'this')
    await enableSync(b.io, 'synced')
    a.ws = { ...a.ws, shortcuts: [...a.ws.shortcuts, { id: 'new-a', title: 'Notion', url: 'https://notion.so' }] }
    b.ws = { ...b.ws, shortcuts: b.ws.shortcuts.filter((s) => s.id !== 's-gmail') }
    await syncCycle(a.io)
    await syncCycle(b.io)
    await settle(a, b)
    const ids = (d: Device) => d.ws.shortcuts.map((s) => s.id).sort()
    expect(ids(a)).toEqual(ids(b))
    expect(ids(a)).toContain('new-a')
    expect(ids(a)).not.toContain('s-gmail')
    // Later cycles never bring Gmail back.
    await settle(a, b)
    expect(ids(a)).not.toContain('s-gmail')
  })

  it('an undone delete (same id back) is not tombstoned any more', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    const b = makeDevice(cloud, 'dev-b')
    await enableSync(a.io, 'this')
    await enableSync(b.io, 'synced')
    const gmail = a.ws.shortcuts[0]
    a.ws = { ...a.ws, shortcuts: a.ws.shortcuts.slice(1) }
    await settle(a, b)
    expect(b.ws.shortcuts.some((s) => s.id === gmail.id)).toBe(false)
    a.clock.now += 1000
    a.ws = { ...a.ws, shortcuts: [gmail, ...a.ws.shortcuts] }
    await settle(a, b)
    expect(b.ws.shortcuts.some((s) => s.id === gmail.id)).toBe(true)
  })

  it('never syncs tasks, notes, timer, weather place, secrets or custom uploads', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a', {
      ...createWorkspace(0),
      note: 'SECRET NOTE',
      intention: { day: '2026-01-01', text: 'PRIVATE INTENTION' },
      tasks: [{ id: 't', title: 'PRIVATE TASK', done: false, createdAt: 0 }],
      weather: { unit: 'f', locate: 'idle', place: { name: 'HOME STREET', lat: 1, lon: 2, source: 'device' } },
      widgetData: { gratitude: { entries: 'PRIVATE GRATITUDE' }, countdown: { label: 'Trip', date: '2027-01-01' } },
      backgroundId: 'custom',
    })
    await enableSync(a.io, 'this')
    const dump = JSON.stringify(cloud.items)
    for (const secret of ['SECRET NOTE', 'PRIVATE INTENTION', 'PRIVATE TASK', 'HOME STREET', 'PRIVATE GRATITUDE', 'backgroundId']) {
      expect(dump).not.toContain(secret)
    }
    expect(dump).toContain('Trip')
  })

  it("a custom photo on one device does not replace the other device's background", async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    const b = makeDevice(cloud, 'dev-b')
    await enableSync(a.io, 'this')
    await enableSync(b.io, 'synced')
    a.ws = { ...a.ws, backgroundId: 'custom' }
    b.ws = { ...b.ws, backgroundId: 'ocean-cliffs' }
    await settle(a, b)
    expect(a.ws.backgroundId).toBe('custom')
    expect(b.ws.backgroundId).toBe('ocean-cliffs')
  })

  it('keeps each device on its own active screen', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    const b = makeDevice(cloud, 'dev-b')
    await enableSync(a.io, 'this')
    await enableSync(b.io, 'synced')
    a.ws = {
      ...a.ws,
      screens: [{ id: 'screen-2', name: 'Work', pinned: { left: ['tasks'], right: [] }, placements: {} }],
      screenOrder: ['screen-1', 'screen-2'],
    }
    await settle(a, b)
    expect(b.ws.screens.map((s) => s.id)).toEqual(['screen-2'])
    expect(b.ws.activeScreenId).toBe('screen-1')
  })
})

describe('turning on', () => {
  const seeded = async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    a.ws = { ...a.ws, accent: 'tide', shortcuts: [{ id: 'a1', title: 'A', url: 'https://a.example' }] }
    await enableSync(a.io, 'this')
    return { cloud, a }
  }

  it('probe says what is there', async () => {
    const { cloud } = await seeded()
    const b = makeDevice(cloud, 'dev-b')
    const p = await probeRemote(b.io)
    expect(p).toMatchObject({ status: 'ok' })
    expect(typeof p === 'object' && p.sections).toContain('look')
    const empty = await probeRemote(makeDevice(makeCloud(), 'x').io)
    expect(empty).toMatchObject({ status: 'empty', sections: [] })
  })

  it('"use this device" replaces the synced copy', async () => {
    const { cloud } = await seeded()
    const b = makeDevice(cloud, 'dev-b')
    b.ws = { ...b.ws, accent: 'dune' }
    await enableSync(b.io, 'this')
    const a2 = makeDevice(cloud, 'dev-c')
    await enableSync(a2.io, 'synced')
    expect(a2.ws.accent).toBe('dune')
  })

  it('"use the synced settings" takes them and snapshots first', async () => {
    const { cloud } = await seeded()
    const b = makeDevice(cloud, 'dev-b')
    b.ws = { ...b.ws, accent: 'dune' }
    await enableSync(b.io, 'synced')
    expect(b.ws.accent).toBe('tide')
    expect(b.ws.shortcuts.map((s) => s.id)).toEqual(['a1'])
    expect(b.snapshots).toBe(1)
  })

  it('"combine" keeps shortcuts from both, synced copy wins elsewhere', async () => {
    const { cloud } = await seeded()
    const b = makeDevice(cloud, 'dev-b')
    b.ws = { ...b.ws, accent: 'dune', shortcuts: [{ id: 'b1', title: 'B', url: 'https://b.example' }] }
    await enableSync(b.io, 'merge')
    expect(b.ws.accent).toBe('tide')
    expect(b.ws.shortcuts.map((s) => s.id).sort()).toEqual(['a1', 'b1'])
    const a = makeDevice(cloud, 'dev-a2')
    await enableSync(a.io, 'synced')
    expect(a.ws.shortcuts.map((s) => s.id).sort()).toEqual(['a1', 'b1'])
  })

  it('combine does not duplicate a tile both devices have under different ids', async () => {
    const { cloud } = await seeded()
    const b = makeDevice(cloud, 'dev-b')
    b.ws = { ...b.ws, shortcuts: [{ id: 'other-id', title: 'A again', url: 'https://a.example/' }] }
    await enableSync(b.io, 'merge')
    expect(b.ws.shortcuts).toHaveLength(1)
  })
})

describe('stopping', () => {
  it('delete removes every synced key, and other devices switch themselves off instead of re-uploading', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    const b = makeDevice(cloud, 'dev-b')
    await enableSync(a.io, 'this')
    await enableSync(b.io, 'synced')
    expect(await disableSync(a.io)).toBe('ok')
    expect(Object.keys(cloud.items).filter((k) => k.startsWith(KEY_PREFIX))).toEqual([])
    expect(a.state.enabled).toBe(false)
    expect((await syncCycle(a.io)).kind).toBe('off')
    expect((await syncCycle(b.io)).kind).toBe('off')
    expect(b.state.enabled).toBe(false)
    expect(b.state.notice).toBe('remote-deleted')
    expect(Object.keys(cloud.items)).toEqual([])
  })
})

describe('gating and failure', () => {
  it('ignores a newer sync format and never writes over it', async () => {
    const cloud = makeCloud()
    cloud.items[MANIFEST_KEY] = { v: SYNC_FORMAT + 1, ws: 99, dev: 'future', at: 1, sections: {} }
    const a = makeDevice(cloud, 'dev-a')
    expect(await enableSync(a.io, 'this')).toEqual({ kind: 'paused', reason: 'newer-format' })
    expect(cloud.writes).toBe(0)
    expect(a.state.enabled).toBe(false)
  })

  it('ignores data written by a newer app version', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    await enableSync(a.io, 'this')
    ;(cloud.items[MANIFEST_KEY] as { ws: number }).ws = 999
    const writes = cloud.writes
    a.ws = { ...a.ws, accent: 'dune' }
    expect(await syncCycle(a.io)).toEqual({ kind: 'paused', reason: 'newer-app' })
    expect(cloud.writes).toBe(writes)
  })

  it('reports unavailable when the area cannot be read', async () => {
    const cloud = makeCloud()
    cloud.down = true
    const a = makeDevice(cloud, 'dev-a')
    expect(await enableSync(a.io, 'this')).toEqual({ kind: 'paused', reason: 'unavailable' })
  })

  it('a failed write changes nothing here and is retried', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    await enableSync(a.io, 'this')
    a.ws = { ...a.ws, accent: 'dune' }
    cloud.failWith = 'rate'
    expect(await syncCycle(a.io)).toEqual({ kind: 'paused', reason: 'rate-limited' })
    cloud.failWith = undefined
    expect(ok(await syncCycle(a.io)).pushed).toEqual(['look'])
  })

  it('waits when another device is mid-update instead of overwriting it, then repairs a stuck section', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    const b = makeDevice(cloud, 'dev-b')
    await enableSync(a.io, 'this')
    await enableSync(b.io, 'synced')
    // Break a chunk: the manifest says one thing, the chunk another.
    const key = Object.keys(cloud.items).find((k) => k.startsWith('st1.look.')) as string
    cloud.items[key] = 'garbage'
    b.ws = { ...b.ws, accent: 'dune' }
    const r = await syncCycle(b.io)
    expect(r).toMatchObject({ kind: 'retry' })
    expect(cloud.items[key]).toBe('garbage')
    const repaired = await syncCycle(b.io, { tornTries: 3 })
    expect(repaired.kind).toBe('ok')
    expect(cloud.items[key]).not.toBe('garbage')
    await syncCycle(a.io)
    expect(a.ws.accent).toBe('dune')
  })

  it('repairs an unreadable manifest by rewriting from this device', async () => {
    const cloud = makeCloud()
    const a = makeDevice(cloud, 'dev-a')
    await enableSync(a.io, 'this')
    cloud.items[MANIFEST_KEY] = 'nonsense'
    const r = ok(await syncCycle(a.io))
    expect(r.pushed.length).toBeGreaterThan(0)
    const b = makeDevice(cloud, 'dev-b')
    expect(await probeRemote(b.io)).toMatchObject({ status: 'ok' })
  })
})
