/**
 * Daily photo: pure rules for choosing, vetting, scheduling and caching one landscape photo a day from
 * Wikimedia Commons. No network and no browser APIs here: the platform layer injects them (see dailyPhotoRefresh.ts).
 * Everything that comes from the network is treated as hostile: validated field by field, never trusted for shape.
 */

/** Commons categories of *featured* pictures: community-reviewed, high quality, nature and landscape only. */
export const DAILY_CATEGORIES = [
  'Featured pictures of landscapes',
  'Featured pictures of mountains',
  'Featured pictures of sunsets',
  'Featured pictures of forests',
] as const

export const DAILY_KEEP_DAYS = 3
export const DAILY_MIN_WIDTH = 1600
export const DAILY_MIN_HEIGHT = 900
/** Landscape only; extreme panoramas would be cropped to a sliver by `object-cover`. */
export const DAILY_MIN_ASPECT = 1.3
export const DAILY_MAX_ASPECT = 2.4
export const DAILY_API_HOST = 'commons.wikimedia.org'
export const DAILY_IMAGE_HOSTS = ['upload.wikimedia.org', 'thumb.wikimedia.org'] as const
export const DAILY_THUMB_WIDTH = 1920

export type DailyCredit = {
  title: string
  author: string
  /** Where to find the author, when the page names one on Wikimedia. */
  authorUrl: string | null
  licence: string
  licenceUrl: string | null
  /** The file's page on Commons. */
  pageUrl: string
}

export type DailyCandidate = { title: string; imageUrl: string; width: number; height: number; credit: DailyCredit }

export type Parsed = { ok: true; candidate: DailyCandidate } | { ok: false; reason: string }

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, max = 2000): string => (typeof v === 'string' && v.length <= max ? v : '')

/** Local calendar day, `YYYY-MM-DD`. */
export const localDay = (now: Date): string => {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`
}

/* ---------- seeded choice ---------- */

const hash = (s: string): number => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) >>> 0
  let t = seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** The same seed always gives the same order, so a day's pick is stable; a new `salt` ("skip") gives a different one. */
export const seededOrder = <T>(items: readonly T[], seed: string): T[] => {
  const out = [...items]
  const next = rng(hash(seed))
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

export const pickCategory = (day: string, salt: number): string => DAILY_CATEGORIES[hash(`cat:${day}:${salt}`) % DAILY_CATEGORIES.length]!

/* ---------- parsing the API ---------- */

/** File titles from a `categorymembers` response. Anything malformed is dropped; the list is capped. */
export const parseCategoryTitles = (json: unknown): string[] => {
  if (!isRecord(json) || !isRecord(json.query) || !Array.isArray(json.query.categorymembers)) return []
  const out: string[] = []
  for (const m of json.query.categorymembers.slice(0, 600)) {
    const t = isRecord(m) ? str(m.title, 250) : ''
    if (/^File:[^|\n]{3,}\.(jpe?g|webp)$/i.test(t)) out.push(t)
  }
  return out
}

/** Entity-decoded plain text of an HTML snippet (Commons metadata is HTML). Rendered only as text. */
export const htmlToText = (html: string, max = 160): string => {
  const text = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos|nbsp);/gi, (_, e: string) => {
      const k = e.toLowerCase()
      if (k === 'amp') return '&'
      if (k === 'lt') return '<'
      if (k === 'gt') return '>'
      if (k === 'quot') return '"'
      if (k === 'apos') return "'"
      if (k === 'nbsp') return ' '
      const code = k.startsWith('#x') ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10)
      return code > 31 && code < 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : ''
    })
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

const httpsUrl = (raw: string): URL | null => {
  try {
    const u = new URL(raw.startsWith('//') ? `https:${raw}` : raw)
    return u.protocol === 'https:' && !u.username && !u.password ? u : null
  } catch {
    return null
  }
}

export const isAllowedImageUrl = (raw: string): boolean => {
  const u = httpsUrl(raw)
  return !!u && !u.port && (DAILY_IMAGE_HOSTS as readonly string[]).includes(u.hostname)
}

const commonsPage = (raw: string): string | null => {
  const u = httpsUrl(raw)
  return u && !u.port && u.hostname === DAILY_API_HOST && u.pathname.startsWith('/wiki/') ? `${u.origin}${u.pathname}` : null
}

/** The author's Wikimedia page, if the credit links one (Commons or a Wikimedia project only). */
const authorLink = (html: string): string | null => {
  const m = /href\s*=\s*"([^"]{1,300})"/i.exec(html)
  if (!m) return null
  const u = httpsUrl(m[1]!.replace(/&amp;/g, '&'))
  if (!u || u.port) return null
  const ok = u.hostname === DAILY_API_HOST || /^[a-z-]{2,12}\.(wikipedia|wikimedia)\.org$/.test(u.hostname)
  return ok ? `${u.origin}${u.pathname}${u.search}` : null
}

/** Licences that allow reuse with attribution (or none): CC0, public domain, CC BY, CC BY-SA. No NC, ND, GFDL-only or unknown terms. */
export const isReusableLicence = (short: string): boolean =>
  /^(CC0( 1\.0)?|Public domain|PDM( 1\.0)?|CC BY(-SA)? [1-4]\.\d( [A-Za-z]{2,3})?)$/i.test(short.trim())

const BLOCKED = new RegExp(
  [
    'nude',
    'nudity',
    'naked',
    'erotic',
    'sexual',
    'bikini',
    'swimwear',
    'lingerie',
    'child',
    'portrait',
    'people',
    'person',
    'woman',
    'women',
    'girl',
    'military',
    'warship',
    'weapon',
    'battle',
    'accident',
    'disaster',
    'corpse',
    'death',
    'killed',
    'violence',
    'terror',
    'hunting',
    'slaughter',
    'blood',
    'crime',
    'protest',
    'advertis',
    'logo',
    'cigarette',
    'smoking',
    'alcohol',
    'drug',
    'slum',
    'refugee',
    'funeral',
    'ruins of war',
  ].join('|'),
  'i',
)

const GOOD_CATEGORY = /featured pictures of (landscapes|mountains|sunsets|forests|astronomy)/i

const meta = (m: Record<string, unknown>, key: string): string => {
  const e = m[key]
  return isRecord(e) ? str(e.value, 6000) : ''
}

export const titleFromFile = (file: string): string =>
  htmlToText(
    file
      .replace(/^File:/i, '')
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/_/g, ' '),
    100,
  )

/** Vets one `pages[]` entry from an `imageinfo` response. Conservative: when unsure, reject. */
export const parseCandidate = (page: unknown): Parsed => {
  const no = (reason: string): Parsed => ({ ok: false, reason })
  if (!isRecord(page)) return no('shape')
  const file = str(page.title, 250)
  if (!file.startsWith('File:')) return no('title')
  const info = Array.isArray(page.imageinfo) && isRecord(page.imageinfo[0]) ? page.imageinfo[0] : null
  if (!info) return no('imageinfo')
  if (info.mime !== 'image/jpeg' && info.mime !== 'image/webp') return no('mime')
  const w = info.width
  const h = info.height
  if (typeof w !== 'number' || typeof h !== 'number' || !Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return no('size')
  if (w < DAILY_MIN_WIDTH || h < DAILY_MIN_HEIGHT) return no('tiny')
  const aspect = w / h
  if (aspect < DAILY_MIN_ASPECT || aspect > DAILY_MAX_ASPECT) return no('aspect')
  const imageUrl = str(info.thumburl, 600) || str(info.url, 600)
  if (!isAllowedImageUrl(imageUrl)) return no('host')
  const pageUrl = commonsPage(str(info.descriptionurl, 600))
  if (!pageUrl) return no('page')
  const m = isRecord(info.extmetadata) ? info.extmetadata : null
  if (!m) return no('metadata')
  const licence = htmlToText(meta(m, 'LicenseShortName'), 40)
  if (!isReusableLicence(licence)) return no('licence')
  if (meta(m, 'NonFree').toLowerCase() === 'true') return no('nonfree')
  if (htmlToText(meta(m, 'Restrictions')) !== '') return no('restrictions')
  const cats = meta(m, 'Categories')
  if (!GOOD_CATEGORY.test(cats)) return no('category')
  if (BLOCKED.test(cats) || BLOCKED.test(htmlToText(meta(m, 'ImageDescription'), 600)) || BLOCKED.test(file)) return no('content')
  const artistHtml = meta(m, 'Artist')
  const author = htmlToText(artistHtml, 80)
  if (!author || /^(unknown|anonymous)/i.test(author)) return no('author')
  const licenceUrlRaw = httpsUrl(meta(m, 'LicenseUrl'))
  const licenceUrl =
    licenceUrlRaw && licenceUrlRaw.hostname === 'creativecommons.org' ? `${licenceUrlRaw.origin}${licenceUrlRaw.pathname}` : null
  return {
    ok: true,
    candidate: {
      title: titleFromFile(file) || 'Untitled',
      imageUrl,
      width: w,
      height: h,
      credit: { title: titleFromFile(file) || 'Untitled', author, authorUrl: authorLink(artistHtml), licence, licenceUrl, pageUrl },
    },
  }
}

/** Candidates from an `imageinfo` response, in the order the titles were asked for. */
export const parseCandidates = (json: unknown, askedTitles: readonly string[]): DailyCandidate[] => {
  if (!isRecord(json) || !isRecord(json.query) || !Array.isArray(json.query.pages)) return []
  const byTitle = new Map<string, DailyCandidate>()
  for (const p of json.query.pages.slice(0, 60)) {
    const r = parseCandidate(p)
    if (r.ok && isRecord(p)) byTitle.set(str(p.title, 250), r.candidate)
  }
  const norm = (t: string) => t.replace(/_/g, ' ')
  return askedTitles.map((t) => byTitle.get(norm(t))).filter((c): c is DailyCandidate => !!c)
}

/** Is a stored credit record usable (it came from IndexedDB, which another tab or an old version could have written)? */
export const sanitizeCredit = (v: unknown): DailyCredit | null => {
  if (!isRecord(v)) return null
  const title = htmlToText(str(v.title, 200), 100)
  const author = htmlToText(str(v.author, 200), 80)
  const licence = htmlToText(str(v.licence, 80), 40)
  const pageUrl = commonsPage(str(v.pageUrl, 600))
  if (!title || !author || !licence || !pageUrl) return null
  const authorUrl = httpsUrl(str(v.authorUrl, 600))
  const licenceUrl = httpsUrl(str(v.licenceUrl, 600))
  return {
    title,
    author,
    licence,
    pageUrl,
    authorUrl: authorUrl && authorLink(`href="${authorUrl.href}"`) ? authorUrl.href : null,
    licenceUrl: licenceUrl?.hostname === 'creativecommons.org' ? licenceUrl.href : null,
  }
}

/* ---------- scheduling ---------- */

export type DailyState = {
  /** Local day of the last successful download. */
  lastSuccessDay: string | null
  failures: number
  /** Epoch ms before which no automatic retry is made. */
  nextAttemptAt: number
  /** "Skip to another" count for `saltDay`; changes which photo is picked. */
  salt: number
  saltDay: string | null
}

export const EMPTY_DAILY_STATE: DailyState = { lastSuccessDay: null, failures: 0, nextAttemptAt: 0, salt: 0, saltDay: null }

const MIN = 60_000
/** 5 min, 10, 20, ... capped at 6 hours. */
export const backoffMs = (failures: number): number => Math.min(6 * 60 * MIN, 5 * MIN * 2 ** Math.max(0, Math.min(failures, 12) - 1))

export const effectiveSalt = (s: DailyState, day: string): number => (s.saltDay === day ? s.salt : 0)

/** Once per local day, only online, and not before the backoff has passed (unless the user asked for it). */
export const shouldRefresh = (s: DailyState, now: Date, online: boolean, ignoreBackoff = false): boolean =>
  online && s.lastSuccessDay !== localDay(now) && (ignoreBackoff || now.getTime() >= s.nextAttemptAt)

export const afterSuccess = (s: DailyState, day: string): DailyState => ({ ...s, lastSuccessDay: day, failures: 0, nextAttemptAt: 0 })

export const afterFailure = (s: DailyState, now: Date): DailyState => {
  const failures = s.failures + 1
  return { ...s, failures, nextAttemptAt: now.getTime() + backoffMs(failures) }
}

export const afterSkip = (s: DailyState, day: string): DailyState => ({ ...s, salt: effectiveSalt(s, day) + 1, saltDay: day })

/** Repairs a state read from storage. */
export const sanitizeDailyState = (v: unknown): DailyState => {
  if (!isRecord(v)) return EMPTY_DAILY_STATE
  const num = (x: unknown, max: number) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max ? Math.floor(x) : 0)
  const day = (x: unknown) => (typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : null)
  return {
    lastSuccessDay: day(v.lastSuccessDay),
    failures: num(v.failures, 1000),
    nextAttemptAt: num(v.nextAttemptAt, 8.64e15),
    salt: num(v.salt, 1000),
    saltDay: day(v.saltDay),
  }
}

/* ---------- cache ---------- */

/** Days to delete so only the newest `keep` remain. */
export const daysToEvict = (days: readonly string[], keep = DAILY_KEEP_DAYS): string[] => {
  const unique = [...new Set(days)].sort().reverse()
  return unique.slice(Math.max(0, keep))
}

/** The newest cached day, which is what an offline new tab shows. */
export const newestDay = (days: readonly string[]): string | null => [...days].sort().reverse()[0] ?? null
