/**
 * Credentials the user pastes (a calendar feed address, a Todoist token) and a small cache of what was fetched
 * with them. Both live in their own storage keys, never in the workspace blob, so they never reach snapshots,
 * backup exports or imports. Only this device holds them (`chrome.storage.local`; `localStorage` in the web build).
 */

type Local = {
  get(k: string): Promise<Record<string, unknown>>
  set(i: Record<string, unknown>): Promise<void>
  remove(k: string): Promise<void>
}
const chromeLocal = (): Local | undefined => (globalThis as { chrome?: { storage?: { local?: Local } } }).chrome?.storage?.local

const read = async (key: string): Promise<string | null> => {
  try {
    const local = chromeLocal()
    if (local) {
      const v = (await local.get(key))[key]
      return typeof v === 'string' ? v : null
    }
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}
const write = async (key: string, value: string): Promise<boolean> => {
  try {
    const local = chromeLocal()
    if (local) await local.set({ [key]: value })
    else window.localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}
const erase = async (key: string): Promise<void> => {
  try {
    const local = chromeLocal()
    if (local) await local.remove(key)
    else window.localStorage.removeItem(key)
  } catch {
    /* nothing to remove */
  }
}

/** `calendar-feed:<widget id>` belongs to an extra Calendar widget. */
export type SecretName = 'calendar-feed' | 'todoist-token' | 'account-token' | 'account-entitlement' | `calendar-feed:${string}`

export const secrets = {
  get: (name: SecretName) => read(`stilltab:secret:${name}`),
  set: (name: SecretName, value: string) => write(`stilltab:secret:${name}`, value),
  remove: (name: SecretName) => erase(`stilltab:secret:${name}`),
}

/** Disposable fetched data (never exported). A record is dropped if it is older than `maxAgeMs` or bigger than `maxChars`. */
export const fetchCache = {
  async get<T>(name: string, maxAgeMs: number): Promise<{ value: T; fetchedAt: number; stale: boolean } | null> {
    try {
      const raw = await read(`stilltab:cache:${name}`)
      const rec = raw ? (JSON.parse(raw) as { fetchedAt?: number; value?: T }) : null
      if (!rec || typeof rec.fetchedAt !== 'number' || rec.value === undefined) return null
      return { value: rec.value, fetchedAt: rec.fetchedAt, stale: Date.now() - rec.fetchedAt > maxAgeMs }
    } catch {
      return null
    }
  },
  async set(name: string, value: unknown, maxChars: number): Promise<void> {
    const raw = JSON.stringify({ fetchedAt: Date.now(), value })
    if (raw.length > maxChars) return erase(`stilltab:cache:${name}`)
    await write(`stilltab:cache:${name}`, raw)
  },
  remove: (name: string) => erase(`stilltab:cache:${name}`),
}
