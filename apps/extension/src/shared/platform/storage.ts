import type { StateStorage } from 'zustand/middleware'
import { addSnapshot, readSnapshots, type Snapshot, type SnapshotMeta } from '@stilltab/core'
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

/** Throws right away if storage cannot be read, so startup can say so instead of waiting for a hydration that never ends. */
export const probeStorage = async (): Promise<void> => void (await area.get(WORKSPACE_KEY))

export const workspaceStorage: StateStorage = {
  async getItem(key) {
    const stored = await area.get(key)
    if (stored !== null || area === webArea) return stored
    // First run after moving from localStorage to chrome.storage: carry the data over.
    const legacy = await webArea.get(key)
    if (legacy !== null) await area.set(key, legacy)
    return legacy
  },
  async setItem(key, value) {
    const previous = await area.get(key)
    if (previous && previous !== value) await saveSnapshots(addSnapshot(await loadSnapshots(), previous, Date.now()))
    lastWritten = value
    await area.set(key, value)
  },
  async removeItem(key) {
    await area.remove(key)
  },
}

/** Calls `cb` when another tab or the service worker changes the workspace. Not for this page's own writes. */
export const onExternalWorkspaceChange = (cb: () => void): void => {
  const onChanged = chromeStorage()?.onChanged
  if (onChanged) {
    onChanged.addListener((changes, areaName) => {
      const c = changes[WORKSPACE_KEY]
      if (areaName === 'local' && c && c.newValue !== lastWritten) cb()
    })
  } else {
    window.addEventListener('storage', (e) => {
      if (e.key === WORKSPACE_KEY && e.newValue !== lastWritten) cb()
    })
  }
}

/**
 * The custom background photo can be large, so it is kept out of the workspace
 * (and out of snapshots). It is loaded once at start so components can read it synchronously.
 */
let customBg: string | null = null

/** Credit for a saved daily photo, shown bottom left; cleared whenever the custom photo changes. Plain localStorage (prefixed, so Erase all removes it). */
const CREDIT_KEY = 'stilltab:custom-credit'
export type PhotoCredit = { text: string; url: string }
export const customCredit = {
  get(): PhotoCredit | null {
    try {
      const raw = window.localStorage.getItem(CREDIT_KEY)
      const v = raw ? (JSON.parse(raw) as PhotoCredit) : null
      return v && typeof v.text === 'string' && typeof v.url === 'string' && /^https:\/\//i.test(v.url) ? v : null
    } catch {
      return null
    }
  },
  set(c: PhotoCredit | null) {
    try {
      if (c) window.localStorage.setItem(CREDIT_KEY, JSON.stringify(c))
      else window.localStorage.removeItem(CREDIT_KEY)
    } catch {
      /* storage unavailable: the credit is simply not kept */
    }
  },
}

export const customBackground = {
  async load() {
    customBg = await area.get(CUSTOM_BG_KEY)
  },
  get: () => customBg,
  async set(dataUrl: string, credit: PhotoCredit | null = null): Promise<boolean> {
    const ok = await area.set(CUSTOM_BG_KEY, dataUrl)
    if (ok) {
      customBg = dataUrl
      customCredit.set(credit)
    }
    return ok
  },
  async clear() {
    customBg = null
    customCredit.set(null)
    await Promise.all([area.remove(CUSTOM_BG_KEY), customVideo.clear().catch(() => undefined)])
  },
}

/** Wipes everything Stilltab keeps on this device, including snapshots. Used by the crash screen's reset. */
export const clearAllLocalData = async () => {
  await Promise.all([area.remove(WORKSPACE_KEY), area.remove(SNAPSHOTS_KEY), customBackground.clear(), removeAllWithPrefix('stilltab:')])
  if (area !== webArea) await webArea.remove(WORKSPACE_KEY)
}

/** Removes every key we own (workspace, snapshots, integration secrets and caches, future keys) so a reset really is a reset. */
const removeAllWithPrefix = async (prefix: string): Promise<void> => {
  try {
    const local = chromeStorage()?.local as (ChromeLocal & { get(key: null): Promise<Record<string, unknown>> }) | undefined
    if (local) {
      const keys = Object.keys(await local.get(null)).filter((k) => k.startsWith(prefix))
      await Promise.all(keys.map((k) => local.remove(k)))
    }
    for (const k of Object.keys(window.localStorage).filter((k) => k.startsWith(prefix))) window.localStorage.removeItem(k)
  } catch {
    /* storage unavailable: nothing to remove */
  }
}
