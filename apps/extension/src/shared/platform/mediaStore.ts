/**
 * A tiny IndexedDB blob store for media too big for chrome.storage (custom videos).
 * Failures are mapped to `MediaStoreError` with a message fit to show the user.
 */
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
}

const VIDEO_KEY = 'custom-video'
const POSTER_KEY = 'custom-video-poster'

type Listener = () => void
const listeners = new Set<Listener>()
const changed = () => listeners.forEach((l) => l())

/** The user's own background video and its still frame. */
export const customVideo = {
  async has(): Promise<boolean> {
    try {
      return !!(await mediaStore.get(VIDEO_KEY))
    } catch {
      return false
    }
  },
  /** Saves both blobs; if either fails, neither is kept. */
  async save(video: Blob, poster: Blob): Promise<void> {
    try {
      await mediaStore.put(VIDEO_KEY, video)
      await mediaStore.put(POSTER_KEY, poster)
    } catch (e) {
      await customVideo.clear().catch(() => undefined)
      throw e
    }
    changed()
  },
  /** Object URLs for playback; the caller revokes them. Null when nothing is stored. */
  async open(): Promise<{ video: string; poster: string | null } | null> {
    const [video, poster] = await Promise.all([mediaStore.get(VIDEO_KEY), mediaStore.get(POSTER_KEY)])
    return video ? { video: URL.createObjectURL(video), poster: poster ? URL.createObjectURL(poster) : null } : null
  },
  async clear(): Promise<void> {
    await Promise.all([mediaStore.remove(VIDEO_KEY), mediaStore.remove(POSTER_KEY)])
    changed()
  },
  /** Runs `cb` whenever the stored video is replaced or removed. Returns an unsubscribe. */
  subscribe(cb: Listener): () => void {
    listeners.add(cb)
    return () => void listeners.delete(cb)
  },
}
