import { isPlain } from './hash'
import type { SkippedSection } from './chunks'
import type { Baseline } from './plan'
import { isSectionId, SECTION_IDS, type SectionId } from './sections'
import type { Tombstone } from './shortcutsMerge'

/** What this device remembers about syncing. Lives in local storage, never in the synced area or in backups. */
export type SyncNotice = 'remote-deleted' | undefined

export type SyncState = {
  enabled: boolean
  /** Random id of this browser profile, used to break ties and to recognise our own writes. */
  device: string
  baseline: Baseline
  /** When each section was last edited here (survives a restart while offline). */
  dirty: Partial<Record<SectionId, number>>
  gone: Tombstone[]
  /** Shortcut ids seen at the last check, so a missing id is known to be a delete. */
  known: string[] | undefined
  lastSyncedAt: number | undefined
  notSynced: SkippedSection[]
  notice: SyncNotice
}

export const newSyncState = (device: string): SyncState => ({
  enabled: false,
  device,
  baseline: {},
  dirty: {},
  gone: [],
  known: undefined,
  lastSyncedAt: undefined,
  notSynced: [],
  notice: undefined,
})

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined)
const sumText = (v: unknown): string | undefined => (typeof v === 'string' && v.length <= 16 && /^[0-9a-f]*$/.test(v) ? v : undefined)

/** Reads a stored state defensively. Never throws; anything unusable gives a switched-off state. */
export const parseSyncState = (raw: unknown, newDevice: () => string): SyncState => {
  let value: unknown = raw
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw)
    } catch {
      value = null
    }
  }
  const r = isPlain(value) ? value : {}
  const device = typeof r.device === 'string' && r.device.length >= 1 && r.device.length <= 64 ? r.device : newDevice()
  const state = newSyncState(device)
  if (r.notice === 'remote-deleted') state.notice = 'remote-deleted'
  if (r.enabled !== true) return state
  state.enabled = true
  if (isPlain(r.baseline)) {
    for (const id of Object.keys(r.baseline)) {
      const e = r.baseline[id]
      if (!isSectionId(id) || !isPlain(e)) continue
      const local = sumText(e.local)
      const remote = sumText(e.remote)
      const at = num(e.at)
      if (local !== undefined && remote !== undefined && at !== undefined) state.baseline[id] = { local, remote, at }
    }
  }
  if (isPlain(r.dirty)) for (const id of SECTION_IDS) if (num(r.dirty[id]) !== undefined) state.dirty[id] = num(r.dirty[id])
  if (Array.isArray(r.gone)) {
    state.gone = r.gone
      .flatMap((g) => (isPlain(g) && typeof g.id === 'string' && num(g.at) !== undefined ? [{ id: g.id, at: num(g.at) as number }] : []))
      .slice(0, 200)
  }
  if (Array.isArray(r.known)) state.known = r.known.filter((k): k is string => typeof k === 'string').slice(0, 200)
  state.lastSyncedAt = num(r.lastSyncedAt)
  if (Array.isArray(r.notSynced)) {
    state.notSynced = r.notSynced.flatMap((s) =>
      isPlain(s) &&
      typeof s.id === 'string' &&
      isSectionId(s.id) &&
      num(s.bytes) !== undefined &&
      (s.reason === 'quota' || s.reason === 'too-big')
        ? [{ id: s.id, bytes: num(s.bytes) as number, reason: s.reason }]
        : [],
    )
  }
  return state
}
