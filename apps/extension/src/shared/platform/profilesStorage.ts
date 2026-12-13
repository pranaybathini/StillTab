import { create } from 'zustand'
import {
  addProfile,
  planFullReset,
  planProfileRestore,
  type SnapshotProfiles,
  PROFILES_KEY,
  profileKey,
  removeProfile,
  renameProfile,
  repairProfileIndex,
  serializeWorkspace,
  switchProfile,
  uid,
  type ProfileError,
  type ProfileIndex,
  type Workspace,
} from '@stilltab/core'
import { customBackground, followProfile, keyValueArea } from './storage'

/**
 * Persistence and shared state for profiles. The live workspace is untouched
 * (see core/profiles.ts); this keeps the index and the parked workspaces of the
 * inactive profiles. Everything here is a no-op until `loadProfiles` has run.
 */

type ProfilesState = { index?: ProfileIndex }
export const useProfiles = create<ProfilesState>(() => ({}))

const io = { read: (k: string) => keyValueArea.get(k), write: (k: string, v: string) => keyValueArea.set(k, v) }

/** The last index string this page wrote, to tell its own writes from another tab's. */
let lastWritten: string | null = null

const writeIndex = async (index: ProfileIndex): Promise<boolean> => {
  const text = JSON.stringify(index)
  lastWritten = text
  const ok = await keyValueArea.set(PROFILES_KEY, text)
  if (ok) {
    useProfiles.setState({ index })
    // A reset or a restore can change which profile is active: its photo and video come with it.
    followProfile(index.activeId)
  }
  return ok
}

const readIndex = async (): Promise<ProfileIndex> => {
  const raw = await keyValueArea.get(PROFILES_KEY)
  // A fixed fallback id keeps two tabs that both find no index from inventing different ones.
  const index = repairProfileIndex(raw, Date.now(), () => 'main')
  if (raw !== JSON.stringify(index)) await writeIndex(index)
  return index
}

let started = false
/** Reads the index once and keeps it in step with other tabs. Safe to call repeatedly. */
export const loadProfiles = async (): Promise<void> => {
  if (started) return
  started = true
  const first = await readIndex()
  followProfile(first.activeId)
  // Once, for people who set a custom photo or video before each profile kept its own.
  await customBackground.migrateLegacy(first.profiles.map((p) => p.id)).catch(() => undefined)
  useProfiles.setState({ index: first })
  const reload = () =>
    void readIndex().then((index) => {
      useProfiles.setState({ index })
      // Another tab switched profile: this tab follows, and so does its photo.
      followProfile(index.activeId)
    })
  const onChanged = (
    globalThis as {
      chrome?: { storage?: { onChanged?: { addListener(cb: (c: Record<string, { newValue?: unknown }>, area: string) => void): void } } }
    }
  ).chrome?.storage?.onChanged
  if (onChanged) {
    onChanged.addListener((changes, area) => {
      const c = changes[PROFILES_KEY]
      if (area === 'local' && c && c.newValue !== lastWritten) reload()
    })
  } else {
    window.addEventListener('storage', (e) => {
      if (e.key === PROFILES_KEY && e.newValue !== lastWritten) reload()
    })
  }
}

export type ProfileOutcome = { ok: true; id?: string } | { ok: false; error: ProfileError }
const current = (): ProfileIndex | undefined => useProfiles.getState().index
const notReady: ProfileOutcome = { ok: false, error: 'missing' }

export const switchTo = async (id: string, live: Workspace, apply: (w: Workspace) => void): Promise<ProfileOutcome> => {
  const index = current()
  if (!index) return notReady
  const r = await switchProfile(
    io,
    index,
    id,
    live,
    (w) => {
      // Before the new workspace shows, so its photo is already on its way.
      followProfile(id)
      apply(w)
    },
    Date.now(),
  )
  if (!r.ok) return r
  lastWritten = JSON.stringify(r.index)
  useProfiles.setState({ index: r.index })
  return { ok: true, id }
}

/** Adds a profile: fresh defaults, or a copy of the live workspace. Does not switch to it. */
export const createProfile = async (name: string, mode: 'fresh' | 'duplicate', live: Workspace): Promise<ProfileOutcome> => {
  const index = current()
  if (!index) return notReady
  const id = uid()
  const r = addProfile(index, name, id, Date.now())
  if (!r.ok) return r
  // Park the copy first: an index entry must never point at data that was not written.
  if (mode === 'duplicate' && !(await keyValueArea.set(profileKey(id), serializeWorkspace(live)))) return { ok: false, error: 'write' }
  // The copy shows the same background kind, so it needs its own copy of the photo or video.
  if (mode === 'duplicate') await customBackground.copy(index.activeId, id).catch(() => undefined)
  return (await writeIndex(r.index)) ? { ok: true, id } : { ok: false, error: 'write' }
}

export const renameProfileTo = async (id: string, name: string): Promise<ProfileOutcome> => {
  const index = current()
  if (!index) return notReady
  const r = renameProfile(index, id, name)
  if (!r.ok) return r
  return (await writeIndex(r.index)) ? { ok: true } : { ok: false, error: 'write' }
}

export const deleteProfile = async (id: string): Promise<ProfileOutcome> => {
  const index = current()
  if (!index) return notReady
  const r = removeProfile(index, id)
  if (!r.ok) return r
  // Index first: a leftover blob is harmless, an index entry without data is not.
  if (!(await writeIndex(r.index))) return { ok: false, error: 'write' }
  await keyValueArea.remove(profileKey(id))
  await customBackground.removeFor(id).catch(() => undefined)
  return { ok: true }
}

/** The index plus every parked workspace, for a snapshot that can bring all profiles back. Undefined until profiles are loaded. */
export const snapshotProfiles = async (): Promise<SnapshotProfiles | undefined> => {
  const index = current()
  if (!index) return undefined
  const blobs: Record<string, string> = {}
  for (const p of index.profiles) {
    if (p.id === index.activeId) continue
    const raw = await keyValueArea.get(profileKey(p.id))
    if (raw) blobs[p.id] = raw
  }
  return { index: JSON.stringify(index), blobs }
}

/** Removes every profile and leaves one fresh "Main". Call after a snapshot has been taken. */
export const resetProfiles = async (): Promise<boolean> => {
  const index = current()
  if (!index) return true
  const plan = planFullReset(index, Date.now())
  if (!(await writeIndex(plan.index))) return false
  await Promise.all(plan.removeKeys.map((k) => keyValueArea.remove(k)))
  return true
}

/** Puts back the profiles a snapshot recorded. The live workspace is restored separately. */
export const restoreProfiles = async (saved: SnapshotProfiles): Promise<boolean> => {
  const plan = planProfileRestore(current(), saved, Date.now())
  for (const [k, v] of plan.writes) if (!(await keyValueArea.set(k, v))) return false
  if (!(await writeIndex(plan.index))) return false
  await Promise.all(plan.removeKeys.map((k) => keyValueArea.remove(k)))
  return true
}
