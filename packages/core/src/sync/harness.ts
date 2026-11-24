import { createWorkspace } from '../workspace'
import type { Workspace } from '../types'
import { newSyncState, type SyncState } from './state'
import type { SyncIO } from './cycle'

/** In-memory stand-ins for two browsers sharing one synced area (test helper, not shipped). */
export type Cloud = {
  items: Record<string, unknown>
  writes: number
  failWith?: 'quota' | 'rate' | 'unavailable' | 'other'
  down?: boolean
}
export const makeCloud = (): Cloud => ({ items: {}, writes: 0 })

export type Device = { io: SyncIO; ws: Workspace; state: SyncState; snapshots: number; applied: number; clock: { now: number } }

export const makeDevice = (cloud: Cloud, name: string, ws: Workspace = createWorkspace(0)): Device => {
  const d: Device = {
    ws,
    state: newSyncState(name),
    snapshots: 0,
    applied: 0,
    clock: { now: 1_000_000 },
    io: undefined as unknown as SyncIO,
  }
  d.io = {
    readAll: async () => {
      if (cloud.down) throw new Error('no sync')
      return structuredClone(cloud.items)
    },
    write: async (set) => {
      if (cloud.failWith) throw { code: cloud.failWith }
      cloud.writes++
      Object.assign(cloud.items, structuredClone(set))
    },
    remove: async (keys) => void keys.forEach((k) => delete cloud.items[k]),
    loadState: async () => structuredClone(d.state),
    saveState: async (s) => void (d.state = structuredClone(s)),
    getWorkspace: () => d.ws,
    applyWorkspace: async (w) => {
      d.snapshots++
      d.applied++
      d.ws = w
    },
    now: () => d.clock.now,
  }
  return d
}
