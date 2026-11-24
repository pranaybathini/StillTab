import { create } from 'zustand'
import type { PauseReason, RemoteSummary, SectionId, SkippedSection } from '@stilltab/core'

export type SyncPhase = 'off' | 'syncing' | 'ok' | 'paused'

export type SyncStatus = {
  phase: SyncPhase
  reason?: PauseReason
  lastSyncedAt?: number
  notSynced: SkippedSection[]
  /** Set when another device deleted the synced copy and this one switched itself off. */
  remoteDeleted: boolean
  /** Whether this browser exposes `storage.sync` at all. */
  available: boolean
  /** What happened last time, for a short line under the status. */
  lastApplied: SectionId[]
}

export const useSyncStatus = create<SyncStatus>(() => ({
  phase: 'off',
  notSynced: [],
  remoteDeleted: false,
  available: true,
  lastApplied: [],
}))

export type { RemoteSummary }
