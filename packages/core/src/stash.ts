/**
 * Tab stash: a window's tabs saved as a named session. Pure logic only; reading and opening real tabs is the
 * extension's `shared/platform/tabs` seam. Stashes are user data (exported in backups) but can be large, so they
 * live under their own storage key rather than in the workspace blob, which is copied into every snapshot.
 */

export const STASH_VERSION = 1
export const MAX_TITLE = 300
export const MAX_URL = 4096
export const MAX_NAME = 80
/** Sanity bound on a single imported stash, not a product limit. */
export const MAX_TABS_PER_STASH = 5000
/** Asking before closing this many tabs after a stash. */
export const CLOSE_CONFIRM_OVER = 10

export type StashTab = { url: string; title: string; pinned?: boolean }
export type Stash = { id: string; name: string; createdAt: number; tabs: StashTab[] }
export type StashState = { version: typeof STASH_VERSION; sessions: Stash[] }

export const emptyStash = (): StashState => ({ version: STASH_VERSION, sessions: [] })

/** A tab as the browser reports it. Without the `tabs` permission url and title are missing. */
export type RawTab = { id?: number; url?: string; title?: string; pinned?: boolean }

/** Only http(s) can be stashed or reopened: never javascript:, data:, file:, blob:, or browser-internal pages. */
export const isStashableUrl = (url: unknown): url is string => {
  if (typeof url !== 'string' || url.length === 0 || url.length > MAX_URL) return false
  try {
    const u = new URL(url)
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.length > 0
  } catch {
    return false
  }
}

export type StashPlan = {
  /** What will be saved, in window order. */
  tabs: StashTab[]
  /** Browser ids of the tabs that were saved, for "close after stash". */
  closableIds: number[]
  skipped: { internal: number; pinned: number; duplicate: number }
}

export type PlanOptions = { includePinned: boolean; dedupe: boolean }

/** Which open tabs to save, and a count of everything left out so the UI can say so. */
export const planStash = (raw: readonly RawTab[], { includePinned, dedupe }: PlanOptions): StashPlan => {
  const tabs: StashTab[] = []
  const closableIds: number[] = []
  const skipped = { internal: 0, pinned: 0, duplicate: 0 }
  const seen = new Set<string>()
  for (const t of raw) {
    if (!isStashableUrl(t.url)) {
      skipped.internal++
      continue
    }
    if (t.pinned && !includePinned) {
      skipped.pinned++
      continue
    }
    const key = new URL(t.url).toString()
    if (dedupe && seen.has(key)) {
      skipped.duplicate++
      // A duplicate is still redundant once the first copy is saved, so it may be closed with it.
      if (typeof t.id === 'number') closableIds.push(t.id)
      continue
    }
    seen.add(key)
    const title = clip(t.title, MAX_TITLE) || hostOfUrl(t.url)
    tabs.push(t.pinned ? { url: t.url, title, pinned: true } : { url: t.url, title })
    if (typeof t.id === 'number') closableIds.push(t.id)
  }
  return { tabs, closableIds, skipped }
}

const clip = (s: unknown, max: number): string => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, max) : '')
const hostOfUrl = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const two = (n: number) => String(n).padStart(2, '0')
/** "24 Nov, 14:32" in the viewer's local time. */
export const defaultStashName = (now: number): string => {
  const d = new Date(now)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${two(d.getHours())}:${two(d.getMinutes())}`
}

export const makeStash = (id: string, now: number, tabs: StashTab[], name?: string): Stash => ({
  id,
  name: clip(name, MAX_NAME) || defaultStashName(now),
  createdAt: now,
  tabs,
})

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Reads one tab defensively; null if its address is unsafe or unusable. */
const readTab = (v: unknown): StashTab | null => {
  if (!isObject(v) || !isStashableUrl(v.url)) return null
  const title = clip(v.title, MAX_TITLE) || hostOfUrl(v.url)
  return v.pinned === true ? { url: v.url, title, pinned: true } : { url: v.url, title }
}

/** Reads stored or imported data. Never throws; unusable stashes and tabs are dropped, duplicate ids made unique. */
export const sanitiseStash = (raw: unknown): StashState => {
  const list = isObject(raw) && Array.isArray(raw.sessions) ? raw.sessions : []
  const ids = new Set<string>()
  const sessions: Stash[] = []
  for (const item of list) {
    if (!isObject(item) || !Array.isArray(item.tabs)) continue
    const tabs = item.tabs
      .slice(0, MAX_TABS_PER_STASH)
      .map(readTab)
      .filter((t): t is StashTab => t !== null)
    if (tabs.length === 0) continue
    const createdAt = typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) ? item.createdAt : 0
    let id = typeof item.id === 'string' && item.id.length > 0 && item.id.length <= 64 ? item.id : `s${sessions.length}-${createdAt}`
    while (ids.has(id)) id += '_'
    ids.add(id)
    sessions.push({ id, name: clip(item.name, MAX_NAME) || defaultStashName(createdAt), createdAt, tabs })
  }
  return { version: STASH_VERSION, sessions }
}

/** Newest first. */
export const addStash = (s: StashState, stash: Stash): StashState => ({ ...s, sessions: [stash, ...s.sessions] })

/** Puts a stash back at its old position (undo of delete); clamps the index. */
export const insertStash = (s: StashState, stash: Stash, index: number): StashState => {
  if (s.sessions.some((x) => x.id === stash.id)) return s
  const at = Math.max(0, Math.min(index, s.sessions.length))
  return { ...s, sessions: [...s.sessions.slice(0, at), stash, ...s.sessions.slice(at)] }
}

export const removeStash = (s: StashState, id: string): StashState => ({ ...s, sessions: s.sessions.filter((x) => x.id !== id) })

/** Renames; a blank name falls back to the date so a stash is never nameless. */
export const renameStash = (s: StashState, id: string, name: string): StashState => ({
  ...s,
  sessions: s.sessions.map((x) => (x.id === id ? { ...x, name: clip(name, MAX_NAME) || defaultStashName(x.createdAt) } : x)),
})

/** Removes one tab; a stash left empty is removed with it. */
export const removeStashTab = (s: StashState, id: string, tabIndex: number): StashState => ({
  ...s,
  sessions: s.sessions
    .map((x) => (x.id === id ? { ...x, tabs: x.tabs.filter((_, i) => i !== tabIndex) } : x))
    .filter((x) => x.tabs.length > 0),
})

export type StashHit = {
  stash: Stash
  /** Indices into `stash.tabs` that match; all tabs when the name matched or there is no query. */ tabs: number[]
}

/** Every word must appear in the stash name, or in a tab's title or address. A matching name shows all its tabs. */
export const searchStashes = (s: StashState, query: string): StashHit[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return s.sessions.map((stash) => ({ stash, tabs: stash.tabs.map((_, i) => i) }))
  const hits: StashHit[] = []
  for (const stash of s.sessions) {
    const name = stash.name.toLowerCase()
    if (words.every((w) => name.includes(w))) {
      hits.push({ stash, tabs: stash.tabs.map((_, i) => i) })
      continue
    }
    const tabs: number[] = []
    stash.tabs.forEach((t, i) => {
      const hay = `${name} ${t.title} ${t.url}`.toLowerCase()
      if (words.every((w) => hay.includes(w))) tabs.push(i)
    })
    if (tabs.length) hits.push({ stash, tabs })
  }
  return hits
}

/** Pinned tabs first (the browser keeps them leftmost), then the rest in saved order. Only safe addresses survive. */
export const restoreOrder = (tabs: readonly StashTab[]): StashTab[] => {
  const safe = tabs.filter((t) => isStashableUrl(t.url))
  return [...safe.filter((t) => t.pinned), ...safe.filter((t) => !t.pinned)]
}

export const countTabs = (s: StashState): number => s.sessions.reduce((n, x) => n + x.tabs.length, 0)

/** Human summary of what was left out, or '' when nothing was. */
export const skippedSummary = (k: StashPlan['skipped']): string => {
  const parts: string[] = []
  if (k.internal) parts.push(`${k.internal} browser or extension ${k.internal === 1 ? 'page' : 'pages'}`)
  if (k.pinned) parts.push(`${k.pinned} pinned`)
  if (k.duplicate) parts.push(`${k.duplicate} ${k.duplicate === 1 ? 'duplicate' : 'duplicates'}`)
  return parts.length ? `Left out: ${parts.join(', ')}.` : ''
}
