import type { Shortcut } from './types'

type Draft = Omit<Shortcut, 'id'> & { id?: string }

/** Updates the shortcut with a matching id, or appends a new one using `newId`. */
export const save = (list: Shortcut[], draft: Draft, newId: () => string): Shortcut[] => {
  const { id, ...rest } = draft
  return id ? list.map((s) => (s.id === id ? { ...rest, id } : s)) : [...list, { ...rest, id: newId() }]
}

export const remove = (list: Shortcut[], id: string): Shortcut[] => list.filter((s) => s.id !== id)

/** Puts a removed shortcut back where it was (the Undo path). */
export const restore = (list: Shortcut[], shortcut: Shortcut, index: number): Shortcut[] => {
  const next = [...list]
  next.splice(Math.min(index, next.length), 0, shortcut)
  return next
}

/** Icon keys offered for shortcuts. The extension maps each key to a drawing; unknown keys fall back to a letter. */
const ICON_RULES: [icon: string, words: string[]][] = [
  ['mail', ['mail', 'gmail', 'outlook', 'proton', 'fastmail']],
  ['calendar', ['calendar', 'cal.com', 'calendly']],
  ['folder', ['drive', 'dropbox', 'box.com', 'onedrive', 'icloud']],
  ['music', ['spotify', 'music', 'soundcloud', 'deezer', 'tidal', 'bandcamp']],
  ['film', ['youtube', 'netflix', 'vimeo', 'twitch', 'hulu', 'disney', 'primevideo', 'hbo']],
  ['newspaper', ['news', 'guardian', 'nytimes', 'bbc', 'cnn', 'reuters', 'medium', 'substack', 'times']],
  ['code', ['github', 'gitlab', 'stackoverflow', 'codepen', 'bitbucket', 'npmjs', 'vercel', 'netlify']],
  ['message', ['slack', 'discord', 'whatsapp', 'telegram', 'messenger', 'signal', 'chat', 'reddit']],
  ['map', ['maps', 'openstreetmap']],
  ['briefcase', ['notion', 'linkedin', 'jira', 'trello', 'asana', 'docs', 'office', 'airtable', 'figma', 'zoom']],
  ['bag', ['amazon', 'etsy', 'ebay', 'shop', 'flipkart', 'aliexpress']],
  ['wallet', ['bank', 'paypal', 'stripe', 'wise', 'revolut', 'coinbase', 'zerodha', 'indmoney']],
  ['plane', ['airbnb', 'booking', 'kayak', 'expedia', 'skyscanner', 'tripadvisor', 'airlines']],
  ['camera', ['instagram', 'flickr', 'photos', 'unsplash', 'pinterest']],
  ['book', ['wikipedia', 'goodreads', 'kindle', 'books', 'archive.org']],
  ['study', ['coursera', 'udemy', 'khanacademy', 'edx', 'duolingo', 'school', 'university', '.edu']],
  ['food', ['recipes', 'allrecipes', 'zomato', 'swiggy', 'ubereats', 'doordash', 'yelp']],
  ['heart', ['health', 'strava', 'fitbit', 'headspace', 'calm.com']],
]

/**
 * Picks a line icon for a site from its address, so new shortcuts match the
 * rest of the page instead of showing a mixed bag of logos. Always returns a
 * key: 'globe' when nothing fits.
 */
export const suggestIcon = (url: string): string => {
  const host = url
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .split(/[/?#]/)[0]
  const rule = ICON_RULES.find(([, words]) => words.some((w) => host.includes(w)))
  return rule ? rule[0] : 'globe'
}

/** Moves the shortcut with `id` so it ends up at `toIndex` (clamped). Returns the same list when nothing changes. */
export const move = (list: Shortcut[], id: string, toIndex: number): Shortcut[] => {
  const from = list.findIndex((s) => s.id === id)
  if (from < 0) return list
  const to = Math.max(0, Math.min(list.length - 1, Math.trunc(toIndex)))
  if (to === from) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

/** Moves one step left (-1) or right (+1); the keyboard and dialog path. */
export const moveBy = (list: Shortcut[], id: string, delta: number): Shortcut[] => {
  const from = list.findIndex((s) => s.id === id)
  return from < 0 ? list : move(list, id, from + delta)
}

/**
 * Where a dragged tile lands: the slot index (0..n-1, in the list without the dragged tile)
 * for a pointer over `rects`, the tile centres in reading order. Rows are matched first so
 * dropping on a lower row never snaps to the row above.
 */
export const slotForPoint = (centres: { x: number; y: number; h: number }[], x: number, y: number): number => {
  if (centres.length === 0) return 0
  let best = 0
  let bestD = Infinity
  centres.forEach((c, i) => {
    const dy = Math.abs(y - c.y) > c.h / 2 ? 1e6 + Math.abs(y - c.y) : 0
    const d = dy + Math.abs(x - c.x)
    if (d < bestD) {
      bestD = d
      best = i
    }
  })
  return x > centres[best].x ? best + 1 : best
}

export type ShortcutEntry =
  | { kind: 'tile'; id: string; shortcut: Shortcut }
  /** `id` is the first member's id: it stands for the folder when ordering and dragging. */
  | { kind: 'folder'; id: string; name: string; items: Shortcut[] }

/** Tidies a typed folder name; empty means "no folder". */
export const cleanFolder = (name: string | undefined): string | undefined => name?.replace(/\s+/g, ' ').trim().slice(0, 24) || undefined

/** What the page shows: plain shortcuts as tiles, and each folder once, where its first member sits. */
export const groupShortcuts = (list: Shortcut[]): ShortcutEntry[] => {
  const out: ShortcutEntry[] = []
  const folders = new Map<string, Extract<ShortcutEntry, { kind: 'folder' }>>()
  for (const s of list) {
    const name = cleanFolder(s.folder)
    if (!name) {
      out.push({ kind: 'tile', id: s.id, shortcut: s })
      continue
    }
    const key = name.toLowerCase()
    const existing = folders.get(key)
    if (existing) existing.items.push(s)
    else {
      const entry = { kind: 'folder' as const, id: s.id, name, items: [s] }
      folders.set(key, entry)
      out.push(entry)
    }
  }
  return out
}

/** Folder names in use, for suggestions. */
export const folderNames = (list: Shortcut[]): string[] => groupShortcuts(list).flatMap((e) => (e.kind === 'folder' ? [e.name] : []))
