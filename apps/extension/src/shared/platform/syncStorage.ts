import { asWriteError, parseSyncState, uid, type SyncState, type SyncWriteError } from '@stilltab/core'
import { keyValueArea } from './storage'

/**
 * The seam to `chrome.storage.sync` (also present in Edge and Firefox). It knows nothing about what is synced: it
 * reads everything, writes a batch, removes keys and reports changes. The browser's own sync (the signed-in profile)
 * carries the data; there is no Stilltab server, account or extra permission. If the browser is not signed in or has
 * sync switched off, `storage.sync` quietly behaves like local storage, which an extension cannot tell apart without
 * the `identity` permission, so the UI says so in plain words instead.
 */

type Items = Record<string, unknown>
type ChromeSync = {
  get(keys: null): Promise<Items>
  set(items: Items): Promise<void>
  remove(keys: string[]): Promise<void>
}
type Changes = Record<string, { oldValue?: unknown; newValue?: unknown }>
type ChromeStorage = { sync?: ChromeSync; onChanged?: { addListener(cb: (c: Changes, area: string) => void): void } }
const storage = (): ChromeStorage | undefined => (globalThis as { chrome?: { storage?: ChromeStorage } }).chrome?.storage

export const syncAvailable = (): boolean => !!storage()?.sync

/** Maps the browser's error text onto the few cases the engine reacts to differently. */
const toError = (e: unknown): SyncWriteError & Error => {
  const message = String((e as { message?: unknown } | null)?.message ?? e)
  const code = /QUOTA_BYTES|MAX_ITEMS/i.test(message)
    ? 'quota'
    : /MAX_WRITE_OPERATIONS|MAX_SUSTAINED/i.test(message)
      ? 'rate'
      : asWriteError(e).code
  return Object.assign(new Error(message), { code })
}

const need = (): ChromeSync => {
  const s = storage()?.sync
  if (!s) throw toError({ code: 'unavailable', message: 'storage.sync is not available' })
  return s
}

export const syncArea = {
  readAll: (): Promise<Items> => need().get(null),
  async write(set: Items): Promise<void> {
    try {
      await need().set(set)
    } catch (e) {
      throw toError(e)
    }
  },
  async remove(keys: string[]): Promise<void> {
    try {
      await need().remove(keys)
    } catch (e) {
      throw toError(e)
    }
  },
  /** Calls `cb` for changes made anywhere (this device included) to the synced area. */
  onChanged(cb: (changes: Changes) => void): void {
    storage()?.onChanged?.addListener((changes, area) => area === 'sync' && cb(changes))
  },
}

const STATE_KEY = 'stilltab:sync:state'
export const syncState = {
  async load(): Promise<SyncState> {
    return parseSyncState(await keyValueArea.get(STATE_KEY), uid)
  },
  async save(s: SyncState): Promise<void> {
    await keyValueArea.set(STATE_KEY, JSON.stringify(s))
  },
}
