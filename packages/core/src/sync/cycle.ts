import type { Workspace } from '../types'
import { buildWrite, KEY_PREFIX, readRemote, type RemoteView, type SkippedSection, type WriteBatch } from './chunks'
import { sumOf } from './hash'
import { planInitial, planSync, remoteWasDeleted, settleBaseline, type InitialMode, type Plan } from './plan'
import { applySections, extractSections, readShortcutsValue, SECTION_IDS, type Extracted, type SectionId } from './sections'
import { trackDeletions } from './shortcutsMerge'
import type { SyncState } from './state'

/**
 * One reconciliation, with every side effect behind `SyncIO` so the whole thing runs (and is tested) without a browser.
 * Order of effects, chosen so a crash or failure at any step is repaired by the next cycle:
 *   1. write to the synced area (one atomic `set`, then remove stale chunks); if it fails nothing else happens,
 *   2. save the new baseline,
 *   3. take a snapshot, then replace the workspace.
 */

export type SyncWriteError = { code: 'quota' | 'rate' | 'unavailable' | 'other' }

export type SyncIO = {
  /** Everything currently in the synced area. Throws if the area is unavailable. */
  readAll(): Promise<Record<string, unknown>>
  /** Throws `SyncWriteError`-shaped errors (see `asWriteError`). */
  write(set: Record<string, unknown>): Promise<void>
  remove(keys: string[]): Promise<void>
  loadState(): Promise<SyncState>
  saveState(s: SyncState): Promise<void>
  getWorkspace(): Workspace
  /** Captures an undo snapshot, then replaces the live workspace. */
  applyWorkspace(w: Workspace): Promise<void>
  now(): number
}

export type PauseReason = 'newer-format' | 'newer-app' | 'unavailable' | 'rate-limited' | 'storage-full' | 'error'

export type CycleResult =
  | { kind: 'off' }
  | { kind: 'paused'; reason: PauseReason }
  /** Another device is mid-update; look again shortly. */
  | { kind: 'retry'; torn: SectionId[] }
  | { kind: 'ok'; applied: SectionId[]; pushed: SectionId[]; conflicts: SectionId[]; skipped: SkippedSection[]; usedBytes?: number }

export const asWriteError = (e: unknown): SyncWriteError => {
  const code = (e as { code?: unknown } | null)?.code
  if (code === 'quota' || code === 'rate' || code === 'unavailable') return { code }
  return { code: 'other' }
}
const pauseFor = (code: SyncWriteError['code']): PauseReason =>
  code === 'quota' ? 'storage-full' : code === 'rate' ? 'rate-limited' : code === 'unavailable' ? 'unavailable' : 'error'

const nonEmpty = (p: Plan) => Object.keys(p.apply).length > 0 || p.push.length > 0

/** Carries out a plan. Returns a pause reason if the write failed (in which case nothing was changed here). */
const execute = async (
  io: SyncIO,
  state: SyncState,
  plan: Plan,
  view: RemoteView,
  keys: string[],
  ws: Workspace,
  local: Extracted,
): Promise<CycleResult> => {
  const now = io.now()
  let batch: WriteBatch | undefined
  if (plan.push.length > 0) {
    batch = buildWrite(view.manifest, keys, plan.push, state.device, now)
    try {
      await io.write(batch.set)
    } catch (e) {
      return { kind: 'paused', reason: pauseFor(asWriteError(e).code) }
    }
    // Stale chunks are only clutter; failing to remove them must not fail the cycle.
    if (batch.remove.length > 0) await io.remove(batch.remove).catch(() => undefined)
  }

  const next = Object.keys(plan.apply).length > 0 ? applySections(ws, plan.apply) : ws
  const shortcutsApplied = plan.apply.shortcuts !== undefined ? readShortcutsValue(plan.apply.shortcuts) : undefined
  const gone = shortcutsApplied?.gone ?? state.gone
  const after = next === ws ? local : extractSections(next, gone)

  const dirty = { ...state.dirty }
  for (const id of SECTION_IDS) if (plan.decisions[id] && plan.decisions[id] !== 'none') delete dirty[id]
  const skipped = batch ? batch.skipped : []
  const written = new Set(batch?.written ?? [])
  const notSynced = [...state.notSynced.filter((s) => !written.has(s.id) && !skipped.some((k) => k.id === s.id)), ...skipped]
  const saved: SyncState = {
    ...state,
    enabled: true,
    baseline: settleBaseline(state.baseline, plan, after, batch),
    dirty,
    gone,
    known: next.shortcuts.map((s) => s.id),
    lastSyncedAt: now,
    notSynced,
    notice: undefined,
  }
  await io.saveState(saved)
  if (next !== ws) await io.applyWorkspace(next)

  const ids = (d: (x: string | undefined) => boolean) => SECTION_IDS.filter((id) => d(plan.decisions[id]))
  return {
    kind: 'ok',
    applied: ids((d) => d === 'pull' || d === 'merge'),
    pushed: batch?.written ?? [],
    conflicts: plan.conflicts,
    skipped: notSynced,
    usedBytes: batch?.usedBytes,
  }
}

const loadView = async (io: SyncIO): Promise<{ view: RemoteView; keys: string[] } | PauseReason> => {
  try {
    const all = await io.readAll()
    return { view: readRemote(all), keys: Object.keys(all).filter((k) => k.startsWith(KEY_PREFIX)) }
  } catch {
    return 'unavailable'
  }
}

const gate = (view: RemoteView): PauseReason | undefined =>
  view.status === 'newer-format' || view.status === 'newer-app' ? view.status : undefined

export type CycleOptions = {
  /** When the first not-yet-synced edit happened (the debounce window start); used to time-stamp edits. */
  pendingSince?: number
  /** Consecutive earlier attempts that found a section mid-update. */
  tornTries?: number
}

/** Steady-state reconciliation. Safe to call as often as wanted: with nothing to do it only reads. */
export const syncCycle = async (io: SyncIO, opts: CycleOptions = {}): Promise<CycleResult> => {
  const state = await io.loadState()
  if (!state.enabled) return { kind: 'off' }
  const loaded = await loadView(io)
  if (typeof loaded === 'string') return { kind: 'paused', reason: loaded }
  const { view, keys } = loaded
  const blocked = gate(view)
  if (blocked) return { kind: 'paused', reason: blocked }
  const now = io.now()

  if (remoteWasDeleted(view, state.baseline)) {
    // Deleted from another device on purpose: switch off here rather than quietly re-uploading it.
    await io.saveState({ ...state, enabled: false, baseline: {}, dirty: {}, notSynced: [], notice: 'remote-deleted' })
    return { kind: 'off' }
  }

  const ws = io.getWorkspace()
  const tracked = trackDeletions(state.known ?? ws.shortcuts.map((s) => s.id), ws.shortcuts, state.gone, now)
  const local = extractSections(ws, tracked.gone)
  const dirty = { ...state.dirty }
  for (const id of SECTION_IDS)
    if (sumOf(local[id]) !== state.baseline[id]?.local && dirty[id] === undefined) dirty[id] = opts.pendingSince ?? now
  const current: SyncState = { ...state, dirty, gone: tracked.gone, known: tracked.known }

  const plan =
    view.status === 'unreadable'
      ? planInitial('this', local, view, now)
      : planSync({
          local,
          baseline: state.baseline,
          dirty,
          remote: view,
          device: state.device,
          now,
          repair: (opts.tornTries ?? 0) >= 3 ? view.torn : [],
        })

  if (!nonEmpty(plan)) {
    await io.saveState({ ...current, lastSyncedAt: view.torn.length > 0 ? state.lastSyncedAt : now })
    return view.torn.length > 0
      ? { kind: 'retry', torn: view.torn }
      : { kind: 'ok', applied: [], pushed: [], conflicts: [], skipped: state.notSynced }
  }
  const result = await execute(io, current, plan, view, keys, ws, local)
  if (result.kind === 'ok' && view.torn.length > 0 && (opts.tornTries ?? 0) < 3) return { kind: 'retry', torn: view.torn }
  return result
}

export type RemoteSummary = { status: RemoteView['status']; sections: SectionId[]; updatedAt?: number }

/** What the synced area holds, for the "which settings do you want?" step. */
export const probeRemote = async (io: SyncIO): Promise<RemoteSummary | PauseReason> => {
  const loaded = await loadView(io)
  if (typeof loaded === 'string') return loaded
  const { view } = loaded
  const blocked = gate(view)
  if (blocked) return blocked
  const sections = SECTION_IDS.filter((id) => view.values[id] !== undefined)
  const times = sections.map((id) => view.manifest?.sections[id]?.at ?? 0)
  return { status: view.status, sections, updatedAt: times.length ? Math.max(...times) : undefined }
}

/** Turns syncing on with the user's choice for the first reconciliation. */
export const enableSync = async (io: SyncIO, mode: InitialMode): Promise<CycleResult> => {
  const state = await io.loadState()
  const loaded = await loadView(io)
  if (typeof loaded === 'string') return { kind: 'paused', reason: loaded }
  const { view, keys } = loaded
  const blocked = gate(view)
  if (blocked) return { kind: 'paused', reason: blocked }
  const now = io.now()
  const ws = io.getWorkspace()
  const known = ws.shortcuts.map((s) => s.id)
  const local = extractSections(ws, [])
  const plan = planInitial(mode, local, view, now)
  const fresh: SyncState = { ...state, enabled: true, baseline: {}, dirty: {}, gone: [], known, notSynced: [], notice: undefined }
  return execute(io, fresh, plan, view, keys, ws, local)
}

/** Stops syncing and removes the synced copy (this device's own settings are untouched). */
export const disableSync = async (io: SyncIO): Promise<'ok' | PauseReason> => {
  const state = await io.loadState()
  const loaded = await loadView(io)
  if (typeof loaded === 'string') return loaded
  // A copy written by a newer version is still ours to delete: the user asked for it to be gone.
  try {
    if (loaded.keys.length > 0) await io.remove(loaded.keys)
  } catch (e) {
    return pauseFor(asWriteError(e).code)
  }
  await io.saveState({
    ...state,
    enabled: false,
    baseline: {},
    dirty: {},
    gone: [],
    known: undefined,
    lastSyncedAt: undefined,
    notSynced: [],
    notice: undefined,
  })
  return 'ok'
}
