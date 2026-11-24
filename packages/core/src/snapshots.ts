import { EXPORT_FORMAT } from './workspace'

/**
 * Rolling local snapshots: a safety net against bad writes, accidental resets
 * and bad imports. Each holds the exact persisted string, so it needs no
 * knowledge of the workspace shape and keeps working as the shape grows.
 */

export type SnapshotReason = 'auto' | 'reset' | 'import' | 'restore'

/** The other profiles at the time of a snapshot (their parked workspaces plus the index), so restoring brings them back. */
export type SnapshotProfiles = { index: string; blobs: Record<string, string> }

export type Snapshot = { at: number; value: string; reason?: SnapshotReason; profiles?: SnapshotProfiles }
export type SnapshotMeta = { reason?: SnapshotReason; profiles?: SnapshotProfiles }

export const SNAPSHOT_REASON_LABEL: Record<SnapshotReason, string> = {
  auto: 'Automatic',
  reset: 'Before reset',
  import: 'Before import',
  restore: 'Before restoring a version',
}

export const SNAPSHOT_MIN_GAP_MS = 15 * 60_000
export const SNAPSHOT_MAX = 6

/**
 * Adds `value` (the state about to be replaced) to a newest-first list.
 * Skips it if it is identical to the newest, or (unless `force`) too soon after it.
 */
export const addSnapshot = (list: Snapshot[], value: string, now: number, force = false, meta: SnapshotMeta = {}): Snapshot[] => {
  const newest = list[0]
  // An identical copy is not stored twice, unless it must carry the other profiles (a reset has to be fully restorable).
  if (newest && newest.value === value && !meta.profiles) {
    return force && meta.reason && newest.reason !== meta.reason ? [{ ...newest, reason: meta.reason }, ...list.slice(1)] : list
  }
  if (!force && newest && now - newest.at < SNAPSHOT_MIN_GAP_MS) return list
  const entry: Snapshot = { at: now, value, reason: meta.reason ?? 'auto' }
  if (meta.profiles) entry.profiles = meta.profiles
  return [entry, ...list].slice(0, SNAPSHOT_MAX)
}

export const snapshotLabel = (s: Snapshot): string => SNAPSHOT_REASON_LABEL[s.reason ?? 'auto']

/** Cheap counts for the list: tasks and shortcuts in the saved workspace, plus the profiles it can bring back. Null if unreadable. */
export const describeSnapshot = (s: Snapshot): { tasks: number; shortcuts: number; profiles?: number } | null => {
  try {
    const st = (JSON.parse(s.value) as { state?: { tasks?: unknown; shortcuts?: unknown } }).state
    if (!st || typeof st !== 'object') return null
    const n = (v: unknown) => (Array.isArray(v) ? v.length : 0)
    const out: { tasks: number; shortcuts: number; profiles?: number } = { tasks: n(st.tasks), shortcuts: n(st.shortcuts) }
    if (s.profiles) {
      const idx = JSON.parse(s.profiles.index) as { profiles?: unknown }
      out.profiles = n(idx.profiles)
    }
    return out
  } catch {
    return null
  }
}

/** Reads a stored list defensively; anything unusable is dropped. */
export const readSnapshots = (raw: unknown): Snapshot[] => {
  let list: unknown = raw
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw)
    } catch {
      return []
    }
  }
  if (!Array.isArray(list)) return []
  return list
    .filter((s): s is Snapshot => !!s && typeof s.at === 'number' && typeof s.value === 'string')
    .map((s) => {
      const p = s.profiles
      const profiles =
        p && typeof p.index === 'string' && p.blobs && typeof p.blobs === 'object'
          ? { index: p.index, blobs: Object.fromEntries(Object.entries(p.blobs).filter(([, v]) => typeof v === 'string')) }
          : undefined
      const reason = s.reason && s.reason in SNAPSHOT_REASON_LABEL ? s.reason : undefined
      return { at: s.at, value: s.value, ...(reason && { reason }), ...(profiles && { profiles }) }
    })
    .slice(0, SNAPSHOT_MAX)
}

/**
 * Re-wraps a snapshot in the backup file format so restoring it goes through
 * the same validation and migration as an import. Null if it is unreadable.
 */
export const snapshotAsBackup = (s: Snapshot): string | null => {
  try {
    const p = JSON.parse(s.value) as { state?: unknown; version?: unknown }
    if (typeof p.version !== 'number' || typeof p.state !== 'object' || p.state === null) return null
    return JSON.stringify({ format: EXPORT_FORMAT, schemaVersion: p.version, exportedAt: new Date(s.at).toISOString(), data: p.state })
  } catch {
    return null
  }
}
