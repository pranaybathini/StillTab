/**
 * Bang shortcuts for the palette: `!g cats`, `cats !yt`. A bang is a trigger plus an https URL template where
 * `{q}` stands for the URL-encoded query. The defaults live here; the user's own are stored by the app and
 * override a default with the same trigger.
 */
export type Bang = { trigger: string; name: string; url: string }

export const DEFAULT_BANGS: readonly Bang[] = [
  { trigger: 'g', name: 'Google', url: 'https://www.google.com/search?q={q}' },
  { trigger: 'ddg', name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q={q}' },
  { trigger: 'yt', name: 'YouTube', url: 'https://www.youtube.com/results?search_query={q}' },
  { trigger: 'gh', name: 'GitHub', url: 'https://github.com/search?q={q}' },
  { trigger: 'w', name: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search={q}' },
  { trigger: 'maps', name: 'Google Maps', url: 'https://www.google.com/maps/search/{q}' },
  { trigger: 'mdn', name: 'MDN', url: 'https://developer.mozilla.org/en-US/search?q={q}' },
  { trigger: 'npm', name: 'npm', url: 'https://www.npmjs.com/search?q={q}' },
]

export const MAX_CUSTOM_BANGS = 20
const TRIGGER = /^[a-z0-9]{1,12}$/

export const cleanTrigger = (t: string): string => t.trim().replace(/^!/, '').toLowerCase()

/** True for an https template that contains `{q}` exactly where a query goes. */
export const isValidTemplate = (url: string): boolean => {
  if (!/^https:\/\/[^\s{}]+\.[^\s{}]+/i.test(url) || !url.includes('{q}')) return false
  try {
    new URL(url.replace(/\{q\}/g, 'x'))
    return true
  } catch {
    return false
  }
}

/** `%s` is what browsers and DuckDuckGo-style lists use; accept it and store `{q}`. */
export const normaliseTemplate = (url: string): string => url.trim().replace(/%s/g, '{q}')

export const makeBang = (trigger: string, url: string, name?: string): Bang | null => {
  const t = cleanTrigger(trigger)
  const u = normaliseTemplate(url)
  if (!TRIGGER.test(t) || !isValidTemplate(u)) return null
  const host = new URL(u.replace(/\{q\}/g, 'x')).hostname.replace(/^www\./, '') // validated just above
  return { trigger: t, name: (name ?? host).slice(0, 30), url: u }
}

/** Drops anything that is not a well-formed bang (storage is untrusted), keeps the first of each trigger. */
export const sanitiseBangs = (value: unknown): Bang[] => {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const out: Bang[] = []
  for (const v of value) {
    if (!v || typeof v !== 'object') continue
    const r = v as Record<string, unknown>
    const b =
      typeof r.trigger === 'string' && typeof r.url === 'string'
        ? makeBang(r.trigger, r.url, typeof r.name === 'string' ? r.name : undefined)
        : null
    if (b && !seen.has(b.trigger)) {
      seen.add(b.trigger)
      out.push(b)
    }
  }
  return out.slice(0, MAX_CUSTOM_BANGS)
}

/** Defaults overridden by the user's own, user's first. */
export const allBangs = (custom: readonly Bang[]): Bang[] => [
  ...custom,
  ...DEFAULT_BANGS.filter((d) => !custom.some((c) => c.trigger === d.trigger)),
]

export const bangUrl = (bang: Bang, query: string): string => bang.url.replace(/\{q\}/g, encodeURIComponent(query))

export type BangMatch = { bang: Bang; text: string }

/** Finds `!trigger rest` or `rest !trigger` (the trigger must be a known bang). */
export const parseBang = (input: string, bangs: readonly Bang[]): BangMatch | null => {
  const s = input.trim()
  const find = (t: string) => bangs.find((b) => b.trigger === t.toLowerCase())
  const lead = /^!([a-z0-9]{1,12})(?:\s+(.*))?$/i.exec(s)
  if (lead) {
    const bang = find(lead[1])
    if (bang) return { bang, text: (lead[2] ?? '').trim() }
  }
  const tail = /^(.*\S)\s+!([a-z0-9]{1,12})$/i.exec(s)
  if (tail) {
    const bang = find(tail[2])
    if (bang) return { bang, text: tail[1].trim() }
  }
  return null
}

/** The bang whose trigger starts with what has been typed after `!` (for a hint while typing `!y`). */
export const suggestBangs = (input: string, bangs: readonly Bang[]): Bang[] => {
  const m = /^!([a-z0-9]{0,12})$/i.exec(input.trim())
  if (!m) return []
  return bangs.filter((b) => b.trigger.startsWith(m[1].toLowerCase()))
}

export type BangCommand = { kind: 'add'; bang: Bang } | { kind: 'remove'; trigger: string } | { kind: 'invalid'; reason: string }

/** `bang add !r https://reddit.com/search?q=%s` or `bang remove !r`. null when the input is not a bang command. */
export const parseBangCommand = (input: string): BangCommand | null => {
  const m = /^bang\s+(add|remove)\s+(.*)$/i.exec(input.trim())
  if (!m) return null
  const parts = m[2].trim().split(/\s+/)
  if (m[1].toLowerCase() === 'remove') {
    const t = cleanTrigger(parts[0] ?? '')
    return TRIGGER.test(t) ? { kind: 'remove', trigger: t } : { kind: 'invalid', reason: 'Use: bang remove !trigger' }
  }
  const bang = parts.length >= 2 ? makeBang(parts[0], parts[1]) : null
  return bang ? { kind: 'add', bang } : { kind: 'invalid', reason: 'Use: bang add !trigger https://site/search?q=%s' }
}
