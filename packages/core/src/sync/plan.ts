import { sumOf } from './hash'
import type { Manifest, PushItem, RemoteView, SectionMeta, WriteBatch } from './chunks'
import { readShortcutsValue, type Extracted, type Incoming, type SectionId, SECTION_IDS } from './sections'
import { mergeShortcuts } from './shortcutsMerge'

/**
 * Deciding what to do for each section, as a pure function of: this device's sections, what this device last saw
 * (the baseline), and what is stored remotely.
 *
 * The baseline records, per section, the checksum of this device's value and of the remote value at the moment they
 * were last known to agree. "Changed here" = this device's checksum differs from the baseline; "changed there" = the
 * remote checksum differs from the baseline. Because the baseline is rewritten after every pull (using the checksum of
 * what this device holds AFTER sanitising), applying remote data never looks like a local edit, so there is no echo
 * loop however the two sides' validation differ.
 *
 * Conflict (changed on both sides): last writer wins per section by its `at` time, ties broken by the larger device
 * id so every device picks the same winner. Shortcuts are merged per tile instead. Clocks are the devices' own, so a
 * badly wrong clock can win unfairly; the snapshot taken before every pull makes that undoable.
 */

export type BaselineEntry = { local: string; remote: string; at: number }
export type Baseline = Partial<Record<SectionId, BaselineEntry>>
export type Decision = 'none' | 'pull' | 'push' | 'merge' | 'converged'

export type Plan = {
  decisions: Partial<Record<SectionId, Decision>>
  /** Values to apply to this device's workspace (for `merge`, the merged value). */
  apply: Incoming
  push: PushItem[]
  /** Sections that changed on both sides with different content. */
  conflicts: SectionId[]
  /** Remote checksum and time per section at planning time, used to settle the baseline. */
  remote: Partial<Record<SectionId, SectionMeta>>
}

export type PlanInput = {
  local: Extracted
  baseline: Baseline
  /** When each section was last edited on this device, if known. */
  dirty: Partial<Record<SectionId, number>>
  remote: RemoteView
  device: string
  now: number
  /** Sections that have stayed unreadable for a while (two devices raced on the manifest): rewrite them from here. */
  repair?: SectionId[]
}

const empty = (remote: RemoteView): Plan => ({ decisions: {}, apply: {}, push: [], conflicts: [], remote: remote.manifest?.sections ?? {} })

/** Is the remote copy something this device synced before and that is now gone (deleted from another device)? */
export const remoteWasDeleted = (remote: RemoteView, baseline: Baseline): boolean =>
  remote.status === 'empty' && Object.keys(baseline).length > 0

const remoteWins = (localAt: number, device: string, meta: SectionMeta): boolean =>
  localAt < meta.at || (localAt === meta.at && device < meta.dev)

export const planSync = ({ local, baseline, dirty, remote, device, now, repair = [] }: PlanInput): Plan => {
  const plan = empty(remote)
  if (remote.status !== 'ok') return plan
  for (const id of SECTION_IDS) {
    if (repair.includes(id)) {
      plan.decisions[id] = 'push'
      plan.push.push({ id, value: local[id], at: Math.max(dirty[id] ?? now, (baseline[id]?.at ?? 0) + 1) })
      continue
    }
    // Another device is mid-update: never write over it, look again shortly.
    if (remote.torn.includes(id)) continue
    const base = baseline[id]
    const meta = remote.manifest?.sections[id]
    const value = remote.values[id]
    const mine = sumOf(local[id])
    const remoteReadable = !!meta && value !== undefined
    const changedHere = !base || base.local !== mine
    const changedThere = remoteReadable && (!base || base.remote !== meta.sum)
    const localAt = dirty[id] ?? (base ? now : 0)
    const pushAt = Math.max(localAt, (base?.at ?? 0) + 1, remoteReadable ? meta.at + 1 : 0)
    const decide = (d: Decision) => (plan.decisions[id] = d)

    if (!changedHere && !changedThere) decide('none')
    else if (changedThere && !changedHere) {
      decide('pull')
      plan.apply[id] = value
    } else if (changedHere && !changedThere) {
      decide('push')
      plan.push.push({ id, value: local[id], at: Math.max(dirty[id] ?? now, (base?.at ?? 0) + 1) })
    } else if (remoteReadable && meta.sum === mine) decide('converged')
    else if (remoteReadable) {
      plan.conflicts.push(id)
      if (id === 'shortcuts') {
        const mineV = readShortcutsValue(local.shortcuts)
        const theirs = readShortcutsValue(value)
        const winnerIsRemote = remoteWins(localAt, device, meta)
        const merged = winnerIsRemote ? mergeShortcuts(theirs, mineV, now) : mergeShortcuts(mineV, theirs, now)
        decide('merge')
        plan.apply[id] = merged
        plan.push.push({ id, value: merged, at: pushAt })
      } else if (remoteWins(localAt, device, meta)) {
        decide('pull')
        plan.apply[id] = value
      } else {
        decide('push')
        plan.push.push({ id, value: local[id], at: pushAt })
      }
    }
  }
  return plan
}

export type InitialMode = 'this' | 'synced' | 'merge'

/**
 * First time on: the user chooses. `this` replaces the synced copy with this device's settings; `synced` takes the
 * synced copy wherever it has one; `merge` also takes the synced copy, except that shortcuts from both devices are
 * kept. Sections the synced copy lacks always come from this device.
 */
export const planInitial = (mode: InitialMode, local: Extracted, remote: RemoteView, now: number): Plan => {
  const plan = empty(remote)
  for (const id of SECTION_IDS) {
    const meta = remote.manifest?.sections[id]
    const value = remote.values[id]
    const takeRemote = mode !== 'this' && meta !== undefined && value !== undefined
    if (!takeRemote) {
      plan.decisions[id] = 'push'
      plan.push.push({ id, value: local[id], at: now })
    } else if (mode === 'merge' && id === 'shortcuts') {
      const merged = mergeShortcuts(readShortcutsValue(value), readShortcutsValue(local.shortcuts), now)
      plan.decisions[id] = 'merge'
      plan.apply[id] = merged
      plan.push.push({ id, value: merged, at: Math.max(now, meta.at + 1) })
    } else {
      plan.decisions[id] = 'pull'
      plan.apply[id] = value
    }
  }
  return plan
}

/**
 * The baseline after a plan has been carried out. `after` is this device's sections AFTER applying (re-extracted from
 * the sanitised workspace); `written` is the outcome of the remote write, if any.
 */
export const settleBaseline = (prev: Baseline, plan: Plan, after: Extracted, written: WriteBatch | undefined): Baseline => {
  const next: Baseline = { ...prev }
  for (const id of SECTION_IDS) {
    const d = plan.decisions[id]
    if (!d || d === 'none') continue
    const local = sumOf(after[id])
    const meta = plan.remote[id]
    const pushed = written?.manifest.sections[id]
    if (d === 'pull' || d === 'converged') next[id] = { local, remote: meta?.sum ?? '', at: meta?.at ?? 0 }
    else if (pushed) next[id] = { local, remote: pushed.sum, at: pushed.at }
    // Did not fit (or was not written): do not retry until it changes again; no remote copy exists any more.
    else next[id] = { local, remote: '', at: prev[id]?.at ?? 0 }
  }
  return next
}

export const sectionsInManifest = (m: Manifest | undefined): SectionId[] => SECTION_IDS.filter((id) => !!m?.sections[id])
