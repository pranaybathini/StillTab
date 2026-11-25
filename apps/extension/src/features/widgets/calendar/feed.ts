import { parseFeedUrl, parseIcs } from '@stilltab/core'
import { FetchError, fetchText } from '@/shared/platform/network'
import { fetchCache } from '@/shared/platform/secrets'

export const FEED_TTL_MS = 15 * 60_000
/** Larger feeds are refused outright (a year of busy calendars is well under this). */
export const MAX_FEED_CHARS = 2_000_000
const CACHE = 'calendar-feed'
/** One cache entry per feed, so two Calendar widgets do not keep replacing each other's copy. */
const cacheKey = (url: string) => {
  let h = 0
  for (const ch of url) h = (Math.imul(31, h) + ch.charCodeAt(0)) | 0
  return `${CACHE}:${(h >>> 0).toString(36)}`
}

/** Where a Calendar widget keeps its feed address: the first one under its old name, extra ones by their id. */
export const calendarSecret = (widgetId: string) => (widgetId === 'calendar' ? 'calendar-feed' : (`calendar-feed:${widgetId}` as const))

export type CachedFeed = { url: string; text: string }

const describeFailure = (e: FetchError): string => {
  if (e.status === 404 || e.status === 410) return 'That calendar address wasn’t found. It may have been reset: copy the new one.'
  if (e.status === 401 || e.status === 403) return 'The calendar refused access. Check that the address is the secret iCal one.'
  if (e.kind === 'network') return 'Couldn’t reach the calendar. Check your connection and the address.'
  return e.message
}

/** Fetches a feed and checks it is a calendar. Throws an Error whose message is fit to show. */
export const loadFeed = async (url: string): Promise<string> => {
  let text = ''
  let failure: string | undefined
  try {
    text = await fetchText(url, { maxChars: MAX_FEED_CHARS })
  } catch (e) {
    failure = e instanceof FetchError ? describeFailure(e) : 'Couldn’t load the calendar.'
  }
  if (failure) throw new Error(failure)
  if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error('That address didn’t return a calendar (iCal) file.')
  return text
}

export const feedOrigin = (url: string | null | undefined): string | undefined => {
  const p = url ? parseFeedUrl(url) : undefined
  return p?.ok ? p.origin : undefined
}

export const feedCache = {
  get: (url: string) =>
    fetchCache
      .get<CachedFeed>(cacheKey(url), FEED_TTL_MS)
      .then((c) => (c && c.value.url === url ? { text: c.value.text, fetchedAt: c.fetchedAt, stale: c.stale } : null)),
  set: (url: string, text: string) => fetchCache.set(cacheKey(url), { url, text } satisfies CachedFeed, MAX_FEED_CHARS + 1000),
  clear: async (url: string) => {
    await fetchCache.remove(cacheKey(url))
    // Entry from before feeds were cached one by one.
    await fetchCache.remove(CACHE)
  },
}

export const eventsFrom = (text: string) => parseIcs(text)
