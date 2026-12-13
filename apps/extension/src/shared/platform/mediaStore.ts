/**
 * A tiny IndexedDB blob store for media too big for chrome.storage (custom videos).
 * Failures are mapped to `MediaStoreError` with a message fit to show the user.
 */
import { activeProfileId } from './activeProfile'

const DB = 'stilltab-media'
const STORE = 'blobs'

export class MediaStoreError extends Error {
  constructor(
    message: string,
    readonly reason: 'quota' | 'unavailable',
  ) {
    super(message)
  }
}

const open = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new MediaStoreError('Local media storage is not available here.', 'unavailable'))
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(new MediaStoreError('Local media storage could not be opened.', 'unavailable'))
  })

const run = async <T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const db = await open()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = work(tx.objectStore(STORE))
    tx.oncomplete = () => {
      db.close()
      resolve(req.result)
    }
    const fail = () => {
      db.close()
      const quota = (tx.error ?? req.error)?.name === 'QuotaExceededError'
      reject(
        quota
          ? new MediaStoreError('There isn’t enough space on this device to keep that video.', 'quota')
          : new MediaStoreError('That could not be saved on this device.', 'unavailable'),
      )
    }
    tx.onerror = fail
    tx.onabort = fail
  })
}

export const mediaStore = {
  get: (key: string) => run<Blob | undefined>('readonly', (s) => s.get(key)),
  put: (key: string, blob: Blob) => run('readwrite', (s) => s.put(blob, key)),
  remove: (key: string) => run('readwrite', (s) => s.delete(key)),
  clear: () => run('readwrite', (s) => s.clear()),
}

/** Before profiles had their own video there was one shared slot under these keys. */
const LEGACY_VIDEO_KEY = 'custom-video'
const LEGACY_POSTER_KEY = 'custom-video-poster'
const videoKey = (id: string) => `${LEGACY_VIDEO_KEY}:${id}`
const posterKey = (id: string) => `${LEGACY_POSTER_KEY}:${id}`

type Listener = () => void
const listeners = new Set<Listener>()
const changed = () => listeners.forEach((l) => l())

/** The user's own background video and its still frame. Each profile keeps its own. */
export const customVideo = {
  async has(): Promise<boolean> {
    try {
      return !!(await mediaStore.get(videoKey(activeProfileId())))
    } catch {
      return false
    }
  },
  /** Saves both blobs; if either fails, neither is kept. */
  async save(video: Blob, poster: Blob): Promise<void> {
    const id = activeProfileId()
    try {
      await mediaStore.put(videoKey(id), video)
      await mediaStore.put(posterKey(id), poster)
    } catch (e) {
      await customVideo.removeFor(id).catch(() => undefined)
      throw e
    }
    changed()
  },
  /** Object URLs for playback; the caller revokes them. Null when nothing is stored. */
  async open(): Promise<{ video: string; poster: string | null } | null> {
    const id = activeProfileId()
    const [video, poster] = await Promise.all([mediaStore.get(videoKey(id)), mediaStore.get(posterKey(id))])
    return video ? { video: URL.createObjectURL(video), poster: poster ? URL.createObjectURL(poster) : null } : null
  },
  /** Removes the active profile's video. */
  async clear(): Promise<void> {
    await customVideo.removeFor(activeProfileId())
    changed()
  },
  /** Removes one profile's video, for example when that profile is deleted. */
  async removeFor(id: string): Promise<void> {
    await Promise.all([mediaStore.remove(videoKey(id)), mediaStore.remove(posterKey(id))])
  },
  /** Gives `to` its own copy of `from`'s video (a duplicated profile). Never throws: a missing copy just means no video. */
  async copy(from: string, to: string): Promise<void> {
    try {
      const [video, poster] = await Promise.all([mediaStore.get(videoKey(from)), mediaStore.get(posterKey(from))])
      if (!video) return
      await mediaStore.put(videoKey(to), video)
      if (poster) await mediaStore.put(posterKey(to), poster)
    } catch {
      /* no space or no storage: the new profile starts without the video */
    }
  },
  /** Every profile's video, for a full reset. */
  async clearAll(): Promise<void> {
    await mediaStore.clear().catch(() => undefined)
    changed()
  },
  /**
   * One-time move from the old shared slot: every profile that exists gets its own copy, so nobody loses the video they saw,
   * then the shared slot goes. If a copy cannot be saved the shared slot stays for the next start.
   */
  async migrateLegacy(ids: string[]): Promise<void> {
    try {
      const [video, poster] = await Promise.all([mediaStore.get(LEGACY_VIDEO_KEY), mediaStore.get(LEGACY_POSTER_KEY)])
      if (!video) return
      for (const id of ids) {
        if (await mediaStore.get(videoKey(id))) continue
        await mediaStore.put(videoKey(id), video)
        if (poster) await mediaStore.put(posterKey(id), poster)
      }
      await Promise.all([mediaStore.remove(LEGACY_VIDEO_KEY), mediaStore.remove(LEGACY_POSTER_KEY)])
      changed()
    } catch {
      /* try again next start */
    }
  },
  /** Tells listeners to read again, after the active profile changed. */
  refresh: changed,
  /** Runs `cb` whenever the stored video is replaced or removed. Returns an unsubscribe. */
  subscribe(cb: Listener): () => void {
    listeners.add(cb)
    return () => void listeners.delete(cb)
  },
}
