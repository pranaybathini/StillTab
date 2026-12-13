import type { StateStorage } from 'zustand/middleware'
import {
  addSnapshot,
  keepHigherVersion,
  mergeStoredWorkspace,
  readSnapshots,
  WORKSPACE_LOCK,
  type Snapshot,
  type SnapshotMeta,
} from '@stilltab/core'
import { activeProfileId, setActiveProfileId } from './activeProfile'
import { customVideo } from './mediaStore'

/**
 * The single persistence seam. In the extension, data lives in
 * `chrome.storage.local` (survives clearing site data, readable by the service
 * worker). In the plain web build it falls back to `localStorage`. Callers
 * never see which one is in use.
 *
 * Safety: the previous value is kept as a rolling snapshot before it is
 * overwritten, so a bad write, reset or import can be recovered from.
 */

type Area = {
  get(key: string): Promise<string | null>
  /** False if the write failed (for example the quota is full). */
  set(key: string, value: string): Promise<boolean>
  remove(key: string): Promise<void>
}

type ChromeLocal = {
  get(key: string): Promise<Record<string, unknown>>
  set(items: Record<string, unknown>): Promise<void>
  remove(key: string): Promise<void>
}
type ChromeStorage = {
  local?: ChromeLocal
  onChanged?: { addListener(cb: (c: Record<string, { newValue?: unknown }>, area: string) => void): void }
}
const chromeStorage = (): ChromeStorage | undefined => (globalThis as { chrome?: { storage?: ChromeStorage } }).chrome?.storage

const webArea: Area = {
  async get(key) {
    try {
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  },
  async set(key, value) {
    try {
      window.localStorage.setItem(key, value)
      return true
    } catch {
      return false
    }
  },
  async remove(key) {
    try {
      window.localStorage.removeItem(key)
    } catch {
      /* storage unavailable: nothing to remove */
    }
  },
}

const chromeArea = (local: ChromeLocal): Area => ({
  async get(key) {
    const v = (await local.get(key))[key]
    return typeof v === 'string' ? v : null
  },
  async set(key, value) {
    try {
      await local.set({ [key]: value })
      return true
    } catch {
      return false
    }
  },
  async remove(key) {
    await local.remove(key)
  },
})

const area: Area = chromeStorage()?.local ? chromeArea(chromeStorage()!.local!) : webArea

/** The raw key/value area, for features that keep their own keys (profiles). Prefer a dedicated seam over using this directly. */
export const keyValueArea: Area = area

export const WORKSPACE_KEY = 'stilltab:workspace'
const SNAPSHOTS_KEY = 'stilltab:snapshots'
const CUSTOM_BG_KEY = 'stilltab:custom-background'

/** The last value this page wrote, so it can tell its own writes from another tab's. */
let lastWritten: string | null = null
/** The stored workspace as this page last read or wrote it: the common ancestor when another tab has saved in between. */
let lastSeen: string | null = null

/** One writer at a time across tabs and the service worker, so read, merge and write cannot interleave. */
const withWorkspaceLock = <T>(fn: () => Promise<T>): Promise<T> => {
  const locks = (globalThis.navigator as { locks?: { request<R>(name: string, cb: () => Promise<R>): Promise<R> } } | undefined)?.locks
  return locks ? locks.request(WORKSPACE_LOCK, fn) : fn()
}

/**
 * How storage reaches the page's live state: `current` is the workspace as the page holds it right now (including changes
 * not saved yet), `adopt` puts a merged result back into the page.
 */
type Bridge = { current: () => string; adopt: (json: string) => void }
let bridge: Bridge | undefined
/** Set once everything was erased: this page must not save again, it is about to reload. */
let erased = false
export const connectWorkspace = (b: Bridge): void => void (bridge = b)

const loadSnapshots = async (): Promise<Snapshot[]> => readSnapshots(await area.get(SNAPSHOTS_KEY))
const saveSnapshots = (list: Snapshot[]) => area.set(SNAPSHOTS_KEY, JSON.stringify(list))

export const snapshots = {
  list: loadSnapshots,
  /** Saves the stored workspace now, ignoring the usual spacing. Call before anything destructive. */
  async capture(meta: SnapshotMeta = {}): Promise<boolean> {
    const current = await area.get(WORKSPACE_KEY)
    if (!current) return true
    return saveSnapshots(addSnapshot(await loadSnapshots(), current, Date.now(), true, meta))
  },
}

/**
 * Throws right away if storage cannot be read, or holds something that is not JSON, so startup can say so
 * instead of waiting for a hydration that never ends.
 */
export const probeStorage = async (): Promise<void> => {
  const raw = await area.get(WORKSPACE_KEY)
  if (raw === null) return
  try {
    JSON.parse(raw)
  } catch {
    throw new Error('The saved workspace is damaged and cannot be read.')
  }
}

/** What the recovery screen needs: the stored text as it is (nothing is changed), and any earlier versions that still parse. */
export const recoveryOptions = async (): Promise<{ raw: string | null; versions: Snapshot[] }> => {
  const parses = (v: string) => {
    try {
      JSON.parse(v)
      return true
    } catch {
      return false
    }
  }
  return { raw: await area.get(WORKSPACE_KEY), versions: (await loadSnapshots()).filter((s) => parses(s.value)) }
}

/** Puts an earlier version back as the saved workspace. The page must be reloaded afterwards. */
export const restoreStoredVersion = (s: Snapshot): Promise<boolean> => area.set(WORKSPACE_KEY, s.value)

/** Whether the latest change could not be saved. The page shows a warning while this is true. */
let saveFailed = false
let pendingWrite: { key: string; value: string } | null = null
const saveListeners = new Set<() => void>()
const setSaveFailed = (v: boolean) => {
  if (v === saveFailed) return
  saveFailed = v
  saveListeners.forEach((l) => l())
}
export const saveStatus = {
  failed: () => saveFailed,
  subscribe(cb: () => void) {
    saveListeners.add(cb)
    return () => void saveListeners.delete(cb)
  },
}

/**
 * Writes the value. If storage is full, the oldest snapshots (recovery copies, not the user's data) are dropped one at a
 * time until it fits, but the newest one is always kept. If it still does not fit, the value is kept in memory and
 * reported, instead of being lost silently.
 */
const persistOrReport = async (key: string, value: string): Promise<boolean> => {
  let ok = await area.set(key, value)
  if (!ok) {
    const list = await loadSnapshots()
    while (!ok && list.length > 1) {
      list.pop() // oldest
      if (!(await saveSnapshots(list))) continue
      ok = await area.set(key, value)
    }
  }
  pendingWrite = ok ? null : { key, value }
  setSaveFailed(!ok)
  return ok
}

/** Tries the unsaved change again (the warning's "Try again"). Any newer change also retries on its own. */
export const retryFailedSave = async (): Promise<void> => {
  if (pendingWrite) void (await persistOrReport(pendingWrite.key, pendingWrite.value))
}

export const workspaceStorage: StateStorage = {
  async getItem(key) {
    const stored = await area.get(key)
    if (stored !== null || area === webArea) return (lastSeen = stored)
    // First run after moving from localStorage to chrome.storage: carry the data over.
    const legacy = await webArea.get(key)
    if (legacy !== null) await area.set(key, legacy)
    return (lastSeen = legacy)
  },
  async setItem(key, value) {
    await withWorkspaceLock(async () => {
      if (erased) return
      // The page's latest state, not the value captured when the save was queued: later edits must not be overwritten by an older one.
      const ours = bridge?.current() ?? value
      const previous = await area.get(key)
      // Someone else saved since this page last looked: combine, rather than overwrite their change.
      const merged = previous !== null && previous !== lastSeen && previous !== ours ? mergeStoredWorkspace(lastSeen, ours, previous) : ours
      // Data written by a newer build keeps its newer version stamp when this (older) build saves it.
      const toWrite = keepHigherVersion(previous, merged)
      if (previous !== toWrite) {
        if (previous) await saveSnapshots(addSnapshot(await loadSnapshots(), previous, Date.now()))
        lastWritten = toWrite
        if (!(await persistOrReport(key, toWrite))) return
      }
      lastSeen = toWrite
      // The page may have changed again while this was saving: fold that in too, so adopting never drops a newer edit.
      // (Also when nothing needed writing: the stored value can be newer than the page, and the base must not move past it.)
      if (toWrite !== ours && bridge) bridge.adopt(mergeStoredWorkspace(ours, bridge.current(), toWrite, toWrite))
    })
  },
  async removeItem(key) {
    await area.remove(key)
  },
}

/**
 * When another tab or the service worker saves, merges their change into this page (keeping any change of its own not saved yet).
 * Not for this page's own writes.
 */
export const onExternalWorkspaceChange = (): void => {
  const pull = () =>
    withWorkspaceLock(async () => {
      const stored = await area.get(WORKSPACE_KEY)
      if (stored === null || stored === lastSeen || !bridge) return
      // Nothing comparable (damaged, other version): take what is stored, as a reload would.
      const merged = mergeStoredWorkspace(lastSeen, bridge.current(), stored, stored)
      lastSeen = stored
      bridge.adopt(merged)
    })
  const onChanged = chromeStorage()?.onChanged
  if (onChanged) {
    onChanged.addListener((changes, areaName) => {
      const c = changes[WORKSPACE_KEY]
      if (areaName === 'local' && c && c.newValue !== lastWritten) void pull()
    })
  } else {
    window.addEventListener('storage', (e) => {
      if (e.key === WORKSPACE_KEY && e.newValue !== lastWritten) void pull()
    })
  }
}

/**
 * The custom background photo can be large, so it is kept out of the workspace (and out of snapshots). Each profile keeps its
 * own, under a key that carries the profile's id. The active profile's photo is loaded at start and whenever the active
 * profile changes, so components can read it synchronously.
 */
let customBg: string | null = null

/** Before profiles had their own photo there was one shared slot under these keys. */
const LEGACY_BG_KEY = CUSTOM_BG_KEY
const bgKey = (id: string) => `${LEGACY_BG_KEY}:${id}`

/** Credit for a saved daily photo, shown bottom left; cleared whenever the custom photo changes. Plain localStorage (prefixed, so Erase all removes it). */
const LEGACY_CREDIT_KEY = 'stilltab:custom-credit'
const creditKey = (id: string) => `${LEGACY_CREDIT_KEY}:${id}`
export type PhotoCredit = { text: string; url: string }
const parseCredit = (raw: string | null): PhotoCredit | null => {
  try {
    const v = raw ? (JSON.parse(raw) as PhotoCredit) : null
    return v && typeof v.text === 'string' && typeof v.url === 'string' && /^https:\/\//i.test(v.url) ? v : null
  } catch {
    return null
  }
}
export const customCredit = {
  get(id: string = activeProfileId()): PhotoCredit | null {
    try {
      return parseCredit(window.localStorage.getItem(creditKey(id)))
    } catch {
      return null
    }
  },
  set(c: PhotoCredit | null, id: string = activeProfileId()) {
    try {
      if (c) window.localStorage.setItem(creditKey(id), JSON.stringify(c))
      else window.localStorage.removeItem(creditKey(id))
    } catch {
      /* storage unavailable: the credit is simply not kept */
    }
  },
}

type Listener = () => void
const bgListeners = new Set<Listener>()
const bgChanged = () => bgListeners.forEach((l) => l())

export const customBackground = {
  /** Reads the active profile's photo. Call after the profile index has loaded. */
  async load() {
    const id = activeProfileId()
    const stored = await area.get(bgKey(id))
    // The profile may have changed while this read was running: do not show another profile's photo.
    if (id !== activeProfileId()) return
    customBg = stored
    bgChanged()
  },
  /** The active profile changed: drop the old photo at once, then read the new one. */
  async reload() {
    customBg = null
    bgChanged()
    customVideo.refresh()
    await customBackground.load()
  },
  get: () => customBg,
  /** For useSyncExternalStore: components repaint when the photo is replaced, removed or the profile changes. */
  subscribe(cb: Listener): () => void {
    bgListeners.add(cb)
    return () => void bgListeners.delete(cb)
  },
  async set(dataUrl: string, credit: PhotoCredit | null = null): Promise<boolean> {
    const ok = await area.set(bgKey(activeProfileId()), dataUrl)
    if (ok) {
      customBg = dataUrl
      customCredit.set(credit)
      bgChanged()
    }
    return ok
  },
  /** Every profile's photo, credit and video: a full reset. */
  async clearAll() {
    customBg = null
    await removeAllWithPrefix(LEGACY_BG_KEY)
    await removeAllWithPrefix(LEGACY_CREDIT_KEY)
    await customVideo.clearAll()
    bgChanged()
  },
  /** One profile's photo, credit and video, for when that profile is deleted. */
  async removeFor(id: string) {
    await area.remove(bgKey(id))
    customCredit.set(null, id)
    await customVideo.removeFor(id).catch(() => undefined)
  },
  /** A duplicated profile starts with its own copy of the photo (and video) it was copied from. */
  async copy(from: string, to: string) {
    const photo = await area.get(bgKey(from))
    if (photo && (await area.set(bgKey(to), photo))) customCredit.set(customCredit.get(from), to)
    await customVideo.copy(from, to)
  },
  /**
   * One-time move from the old shared photo: every profile that exists gets its own copy, so nobody loses the picture they
   * saw, then the shared one goes. If a copy cannot be saved the shared one stays for the next start.
   */
  async migrateLegacy(ids: string[]) {
    const legacy = await area.get(LEGACY_BG_KEY)
    if (legacy) {
      let saved = true
      for (const id of ids) if (!(await area.get(bgKey(id))) && !(await area.set(bgKey(id), legacy))) saved = false
      if (saved) await area.remove(LEGACY_BG_KEY)
    }
    try {
      const credit = parseCredit(window.localStorage.getItem(LEGACY_CREDIT_KEY))
      if (credit) for (const id of ids) if (!customCredit.get(id)) customCredit.set(credit, id)
      window.localStorage.removeItem(LEGACY_CREDIT_KEY)
    } catch {
      /* no localStorage: nothing to move */
    }
    await customVideo.migrateLegacy(ids)
  },
}

/** The active profile changed (a switch here, or in another tab): show that profile's photo and video. */
export const followProfile = (id: string): void => {
  if (setActiveProfileId(id)) void customBackground.reload()
}

/** Wipes everything Stilltab keeps on this device, including snapshots. Used by the crash screen's reset. */
export const clearAllLocalData = async () => {
  // Under the workspace lock, so no save is half-way, and with this page's later saves switched off: a save that was already
  // queued would otherwise write the old data back after the wipe and the reload would find it.
  await withWorkspaceLock(async () => {
    erased = true
    await Promise.all([
      area.remove(WORKSPACE_KEY),
      area.remove(SNAPSHOTS_KEY),
      customBackground.clearAll(),
      removeAllWithPrefix('stilltab:'),
    ])
    if (area !== webArea) await webArea.remove(WORKSPACE_KEY)
  })
}

/** Removes every key we own (workspace, snapshots, integration secrets and caches, future keys) so a reset really is a reset. */
const removeAllWithPrefix = async (prefix: string): Promise<void> => {
  try {
    const local = chromeStorage()?.local as (ChromeLocal & { get(key: null): Promise<Record<string, unknown>> }) | undefined
    if (local) {
      const keys = Object.keys(await local.get(null)).filter((k) => k.startsWith(prefix))
      await Promise.all(keys.map((k) => local.remove(k)))
    }
    const ls = window.localStorage
    const keys = Array.from({ length: ls.length }, (_, i) => ls.key(i)).filter((k): k is string => !!k && k.startsWith(prefix))
    for (const k of keys) ls.removeItem(k)
  } catch {
    /* storage unavailable: nothing to remove */
  }
}
