/**
 * The calendar feed address the user pastes. It is a secret (anyone with it can read the calendar), so this
 * module only decides what is acceptable and which single origin needs a host permission.
 */

export type FeedUrl = { ok: true; url: string; origin: string } | { ok: false; message: string }

/** Accepts https:// and webcal:// (which is https in practice). Anything else is refused with a plain reason. */
export const parseFeedUrl = (raw: string): FeedUrl => {
  const text = raw.trim().replace(/^webcals?:\/\//i, 'https://')
  if (!text) return { ok: false, message: 'Paste the calendar’s iCal address.' }
  let u: URL
  try {
    u = new URL(text)
  } catch {
    return { ok: false, message: 'That doesn’t look like a web address.' }
  }
  if (u.protocol !== 'https:') return { ok: false, message: 'Only secure (https) calendar addresses are supported.' }
  if (u.username || u.password) return { ok: false, message: 'Remove the user name and password from the address.' }
  // Chrome match patterns carry no port.
  return { ok: true, url: u.href, origin: `https://${u.hostname}/*` }
}

export type FeedProvider = 'google' | 'outlook' | 'apple' | 'proton'

type KnownHost = { provider: FeedProvider; label: string; test: (host: string) => boolean; pattern: string }

/**
 * The calendar hosts Stilltab's manifest names as optional host permissions. The runtime request for a feed
 * can only be granted if its origin falls inside one of these patterns, so keep this list and `wxt.config.ts`
 * in step (a test checks that).
 */
export const FEED_HOSTS: readonly KnownHost[] = [
  { provider: 'google', label: 'Google Calendar', test: (h) => h === 'calendar.google.com', pattern: 'https://calendar.google.com/*' },
  {
    provider: 'outlook',
    label: 'Outlook',
    test: (h) => h === 'outlook.office365.com' || h === 'outlook.live.com',
    pattern: 'https://outlook.office365.com/*',
  },
  { provider: 'apple', label: 'iCloud', test: (h) => h.endsWith('.icloud.com'), pattern: 'https://*.icloud.com/*' },
  { provider: 'proton', label: 'Proton Calendar', test: (h) => h === 'calendar.proton.me', pattern: 'https://calendar.proton.me/*' },
]
/** Outlook.com (personal) is the second Outlook host; it needs its own manifest pattern. */
export const FEED_MANIFEST_PATTERNS: readonly string[] = [...FEED_HOSTS.map((h) => h.pattern), 'https://outlook.live.com/*']

export type SupportedFeed =
  { ok: true; url: string; origin: string; host: string; provider: FeedProvider; label: string } | { ok: false; message: string }

/**
 * `parseFeedUrl` plus the checks the guided setup needs: the host must be one Stilltab can ask the browser
 * for, and the address must look like a calendar file rather than the calendar's web page.
 */
export const parseSupportedFeedUrl = (raw: string): SupportedFeed => {
  const p = parseFeedUrl(raw)
  if (!p.ok) return p
  const host = new URL(p.url).hostname.toLowerCase()
  const known = FEED_HOSTS.find((h) => h.test(host))
  if (!known) {
    return {
      ok: false,
      message: `Stilltab can read calendars from Google, Outlook, iCloud and Proton. ${host} isn’t one of those.`,
    }
  }
  const path = new URL(p.url).pathname.toLowerCase()
  if (path.endsWith('.html') || path.endsWith('.htm')) {
    return { ok: false, message: 'That is the calendar’s web page. Use the link that ends in .ics instead.' }
  }
  if (known.provider === 'google' && !path.includes('/ical/')) {
    return {
      ok: false,
      message: 'That doesn’t look like Google’s “Secret address in iCal format”. It contains /calendar/ical/ and ends in basic.ics.',
    }
  }
  return { ok: true, url: p.url, origin: p.origin, host, provider: known.provider, label: known.label }
}
