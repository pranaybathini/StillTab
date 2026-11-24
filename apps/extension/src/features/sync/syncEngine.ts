import {
  disableSync,
  enableSync,
  probeRemote,
  syncCycle,
  type CycleResult,
  type InitialMode,
  type PauseReason,
  type RemoteSummary,
  type SyncIO,
} from '@stilltab/core'
import { snapshots } from '@/shared/platform/storage'
import { syncArea, syncAvailable, syncState } from '@/shared/platform/syncStorage'
import { useToast } from '@/shared/toast/toastStore'
import { currentWorkspace, useWorkspace } from '@/state/store'
import { useSyncStatus } from './syncStatus'

/**
 * Runs syncing in the page. Writes are debounced (2.5 s after the last edit) and spaced at least 5 s apart, so even
 * constant editing stays far inside Chrome's limits (120 writes a minute, 1,800 an hour). Reads of other devices'
 * changes are debounced shorter. Cycles are serialised across tabs with a Web Lock, and every cycle is idempotent, so
 * overlapping triggers cannot loop or double-apply.
 */

const WRITE_DEBOUNCE_MS = 2_500
const MIN_WRITE_GAP_MS = 5_000
const REMOTE_DEBOUNCE_MS = 800
const TORN_RETRY_MS = 3_000
const RATE_RETRY_MS = 65_000
const OFFLINE_RETRY_MS = 60_000

const io: SyncIO = {
  readAll: () => syncArea.readAll(),
  write: (set) => syncArea.write(set),
  remove: (keys) => syncArea.remove(keys),
  loadState: () => syncState.load(),
  saveState: (s) => syncState.save(s),
  getWorkspace: currentWorkspace,
  async applyWorkspace(next) {
    // Same undo path as "Earlier versions": the stored copy is snapshotted before it is replaced.
    await snapshots.capture()
    const before = currentWorkspace()
    useWorkspace.getState().replaceWorkspace(next)
    useToast.getState().show({
      message: 'Settings updated from another device',
      action: { label: 'Undo', run: () => useWorkspace.getState().replaceWorkspace(before) },
    })
  },
  now: () => Date.now(),
}

const locked = <T>(fn: () => Promise<T>): Promise<T> => {
  const locks = (globalThis.navigator as Navigator | undefined)?.locks
  return locks ? locks.request('stilltab-sync', fn) : fn()
}

let started = false
let device: string | undefined
let timer: number | undefined
let pendingSince: number | undefined
let lastRun = 0
let tornTries = 0

const show = (r: CycleResult) => {
  const set = useSyncStatus.setState
  if (r.kind === 'off') set({ phase: 'off' })
  else if (r.kind === 'paused') set({ phase: 'paused', reason: r.reason })
  else if (r.kind === 'retry') set({ phase: 'syncing', reason: undefined })
  else set({ phase: 'ok', reason: undefined, notSynced: r.skipped, lastApplied: r.applied })
}

const refreshFromState = async () => {
  const s = await syncState.load()
  device = s.device
  useSyncStatus.setState({ lastSyncedAt: s.lastSyncedAt, notSynced: s.notSynced, remoteDeleted: s.notice === 'remote-deleted' })
  return s
}

const schedule = (ms: number) => {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => void run(), ms)
}

const run = async (): Promise<void> => {
  if (useSyncStatus.getState().phase === 'off') return
  const wait = lastRun + MIN_WRITE_GAP_MS - Date.now()
  if (wait > 0) return schedule(wait)
  useSyncStatus.setState({ phase: 'syncing' })
  const since = pendingSince
  pendingSince = undefined
  let result: CycleResult
  try {
    result = await locked(() => syncCycle(io, { pendingSince: since, tornTries }))
  } catch {
    result = { kind: 'paused', reason: 'error' }
  }
  lastRun = Date.now()
  show(result)
  await refreshFromState()
  if (result.kind === 'retry') {
    tornTries += 1
    schedule(TORN_RETRY_MS)
  } else tornTries = 0
  if (result.kind === 'paused') {
    if (result.reason === 'rate-limited') schedule(RATE_RETRY_MS)
    else if (result.reason === 'unavailable' || result.reason === 'error') schedule(OFFLINE_RETRY_MS)
  }
  if (result.kind === 'off') useSyncStatus.setState({ phase: 'off' })
}

let subscribed = false
/** Hooks the debounced writer and the remote-change listener, once, the first time syncing is on. */
const ensureSubscribed = () => {
  if (subscribed) return
  subscribed = true
  useWorkspace.subscribe(() => {
    if (useSyncStatus.getState().phase === 'off') return
    pendingSince ??= Date.now()
    schedule(WRITE_DEBOUNCE_MS)
  })
  syncArea.onChanged((changes) => {
    if (useSyncStatus.getState().phase === 'off') return
    const manifest = changes['st1.m']?.newValue as { dev?: unknown } | undefined
    // Written by this browser profile (this tab or another): that writer already updated the workspace.
    if (manifest && manifest.dev === device) return
    if (Object.keys(changes).some((k) => k.startsWith('st1.'))) schedule(REMOTE_DEBOUNCE_MS)
  })
}

/** Called once at startup (after the workspace has loaded). Does nothing while syncing is off. */
export const startSync = async (): Promise<void> => {
  if (started) return
  started = true
  const available = syncAvailable()
  useSyncStatus.setState({ available })
  if (!available) return
  const s = await refreshFromState()
  if (!s.enabled) return
  useSyncStatus.setState({ phase: 'syncing' })
  ensureSubscribed()
  void run()
}

export type ProbeOutcome = { kind: 'remote'; summary: RemoteSummary } | { kind: 'paused'; reason: PauseReason }

/** What is already in the synced area, so the user can choose how to start. */
export const probeSync = async (): Promise<ProbeOutcome> => {
  const r = await probeRemote(io).catch((): PauseReason => 'error')
  return typeof r === 'string' ? { kind: 'paused', reason: r } : { kind: 'remote', summary: r }
}

export const turnOnSync = async (mode: InitialMode): Promise<void> => {
  useSyncStatus.setState({ phase: 'syncing', reason: undefined, remoteDeleted: false })
  let r: CycleResult
  try {
    r = await locked(() => enableSync(io, mode))
  } catch {
    r = { kind: 'paused', reason: 'error' }
  }
  lastRun = Date.now()
  if (r.kind === 'paused') {
    // Never got going: stay off, but tell the user why.
    useSyncStatus.setState({ phase: 'off', reason: r.reason })
    return
  }
  ensureSubscribed()
  show(r)
  await refreshFromState()
}

export const syncNow = async (): Promise<void> => {
  tornTries = 0
  lastRun = 0
  await run()
}

export const turnOffSync = async (): Promise<boolean> => {
  window.clearTimeout(timer)
  const r = await locked(() => disableSync(io)).catch((): PauseReason => 'error')
  if (r !== 'ok') {
    useSyncStatus.setState({ phase: 'paused', reason: r })
    return false
  }
  useSyncStatus.setState({ phase: 'off', reason: undefined, notSynced: [], lastSyncedAt: undefined, remoteDeleted: false, lastApplied: [] })
  return true
}
