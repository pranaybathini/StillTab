/**
 * Daily photo plumbing: the only place that talks to Wikimedia Commons, IndexedDB and canvas for it.
 * Rules (what to pick, when, what to keep) are in `@stilltab/core` (dailyPhoto.ts).
 *
 * Network: three kinds of GET, all anonymous: `credentials: 'omit'` (no cookies sent or stored),
 * `referrerPolicy: 'no-referrer'`, and no custom headers (so no CORS preflight). Both Wikimedia hosts answer
 * `Access-Control-Allow-Origin: *`, so no host permission is needed. The only identifying request data is what
 * every web request carries: IP address, browser User-Agent, and the extension page's `Origin`.
 */
import {
  DAILY_API_HOST,
  DAILY_MIN_HEIGHT,
  DAILY_MIN_WIDTH,
  afterSkip,
  localDay,
  newestDay,
  refreshDailyPhoto,
  sanitizeCredit,
  sanitizeDailyState,
  type DailyCredit,
  type DailyDeps,
  type DailyState,
  type RefreshResult,
} from '@stilltab/core'

const DB = 'stilltab-daily-photo'
const STORE = 'days'
const STATE_KEY = 'stilltab:cache:daily-photo-state'
const MAX_DOWNLOAD_BYTES = 12 * 1024 * 1024
const MAX_EDGE = 2560
const QUALITY = 0.85

export type CachedPhoto = { day: string; blob: Blob; width: number; height: number; credit: DailyCredit }

/* ---------- IndexedDB ---------- */

const open = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('unavailable'))
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'day' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(new Error('unavailable'))
  })

const run = async <T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const db = await open()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = work(tx.objectStore(STORE))
    tx.oncomplete = () => (db.close(), resolve(req.result))
    tx.onerror = tx.onabort = () => (db.close(), reject(tx.error ?? new Error('failed')))
  })
}

const validRecord = (v: unknown): CachedPhoto | null => {
  if (typeof v !== 'object' || v === null) return null
  const r = v as Record<string, unknown>
  const credit = sanitizeCredit(r.credit)
  if (typeof r.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(r.day) || !(r.blob instanceof Blob) || !credit) return null
  return { day: r.day, blob: r.blob, width: Number(r.width) || 0, height: Number(r.height) || 0, credit }
}

const store = {
  put: (r: CachedPhoto) => run('readwrite', (s) => s.put(r)),
  days: async (): Promise<string[]> => (await run<IDBValidKey[]>('readonly', (s) => s.getAllKeys())).map(String),
  get: async (day: string) => validRecord(await run('readonly', (s) => s.get(day))),
  remove: (day: string) => run('readwrite', (s) => s.delete(day)),
  clear: () => run('readwrite', (s) => s.clear()),
}

/** The newest cached photo (what an offline tab shows), or null. Never throws. */
export const latestDailyPhoto = async (): Promise<CachedPhoto | null> => {
  try {
    const day = newestDay(await store.days())
    return day ? await store.get(day) : null
  } catch {
    return null
  }
}

/* ---------- state ---------- */

export const loadDailyState = (): DailyState => {
  try {
    return sanitizeDailyState(JSON.parse(window.localStorage.getItem(STATE_KEY) ?? 'null'))
  } catch {
    return sanitizeDailyState(null)
  }
}
const saveDailyState = (s: DailyState): void => {
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(s))
  } catch {
    /* storage unavailable: the next tab simply tries again */
  }
}

/* ---------- network and image ---------- */

const get = async (url: string, as: 'json' | 'blob'): Promise<unknown> => {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30_000)
  try {
    const res = await fetch(url, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: as === 'json' ? 'no-store' : 'default',
      redirect: 'follow',
      signal: ctrl.signal,
    })
    if (!res.ok) throw new Error(`status ${res.status}`)
    if (as === 'json') return await res.json()
    const declared = Number(res.headers.get('content-length') ?? 0)
    if (declared > MAX_DOWNLOAD_BYTES) throw new Error('too large')
    const blob = await res.blob()
    if (blob.size > MAX_DOWNLOAD_BYTES) throw new Error('too large')
    return blob
  } finally {
    clearTimeout(timer)
  }
}

const api = (params: Record<string, string>): string =>
  `https://${DAILY_API_HOST}/w/api.php?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })}`

/** Decode, downscale to at most 2560 px on the long edge, re-encode as WebP (JPEG where WebP is unavailable). */
const processImage = async (blob: Blob): Promise<{ blob: Blob; width: number; height: number } | null> => {
  if (!/^image\/(jpeg|webp|png)$/.test(blob.type)) return null
  let bmp: ImageBitmap
  try {
    bmp = await createImageBitmap(blob)
  } catch {
    return null
  }
  try {
    if (bmp.width < DAILY_MIN_WIDTH || bmp.height < DAILY_MIN_HEIGHT || bmp.width > 12000 || bmp.height > 12000) return null
    const scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height))
    const w = Math.round(bmp.width * scale)
    const h = Math.round(bmp.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(bmp, 0, 0, w, h)
    const encode = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, QUALITY))
    let out = await encode('image/webp')
    if (!out || out.type !== 'image/webp') out = await encode('image/jpeg')
    return out ? { blob: out, width: w, height: h } : null
  } finally {
    bmp.close()
  }
}

const deps: DailyDeps<Blob> = {
  listCategory: (category) =>
    get(
      api({ action: 'query', list: 'categorymembers', cmtitle: `Category:${category}`, cmtype: 'file', cmlimit: '500', cmprop: 'title' }),
      'json',
    ),
  imageInfo: (titles, width) =>
    get(
      api({
        action: 'query',
        titles: titles.join('|'),
        prop: 'imageinfo',
        iiprop: 'url|size|mime|extmetadata',
        iiurlwidth: String(width),
        iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|ImageDescription|Restrictions|NonFree|Categories',
      }),
      'json',
    ),
  download: async (url) => (await get(url, 'blob')) as Blob,
  process: processImage,
  save: async (r) => {
    await store.put(r)
  },
  listDays: () => store.days(),
  remove: async (day) => {
    await store.remove(day)
  },
  loadState: loadDailyState,
  saveState: saveDailyState,
}

/* ---------- public actions ---------- */

type Listener = () => void
const listeners = new Set<Listener>()
/** Subscribe to changes the user caused (use now, skip, remove). A silent background refresh does not notify. */
export const onDailyPhotoChange = (cb: Listener): (() => void) => (listeners.add(cb), () => void listeners.delete(cb))
export const notifyDailyPhotoChange = () => listeners.forEach((l) => l())

const online = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false)

/** One refresh at a time across tabs (Web Locks where available). */
const exclusive = async <T>(work: () => Promise<T>, fallback: T): Promise<T> => {
  const locks = (navigator as { locks?: LockManager }).locks
  if (!locks) return work()
  const result = await locks.request('stilltab-daily-photo', { ifAvailable: true }, async (lock) => (lock ? work() : fallback))
  return result
}

export const refreshDailyNow = (opts: { force?: boolean } = {}): Promise<RefreshResult> =>
  exclusive(() => refreshDailyPhoto(deps, new Date(), { online: online(), force: opts.force }), { status: 'skipped' })

/** Pick a different photo for today. */
export const skipDailyPhoto = (): Promise<RefreshResult> => {
  saveDailyState(afterSkip(loadDailyState(), localDay(new Date())))
  return refreshDailyNow({ force: true })
}

/** Delete every cached daily photo and the schedule. */
export const clearDailyPhotos = async (): Promise<void> => {
  await store.clear().catch(() => undefined)
  try {
    window.localStorage.removeItem(STATE_KEY)
  } catch {
    /* nothing stored */
  }
  notifyDailyPhotoChange()
}

/** Milliseconds until the next automatic retry is allowed, or null when none is pending. */
export const dailyRetryDelay = (): number | null => {
  const s = loadDailyState()
  return s.failures > 0 ? Math.max(1000, s.nextAttemptAt - Date.now()) : null
}

export const dailyOnlineEvents = {
  add: (cb: Listener) => window.addEventListener('online', cb),
  remove: (cb: Listener) => window.removeEventListener('online', cb),
}
