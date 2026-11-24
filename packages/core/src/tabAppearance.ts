/** Pure text rules for the browser tab's title and icon. Drawing the icon lives in the extension. */

const pad = (n: number) => String(n).padStart(2, '0')

/** "24:59" (or "1:05:00" past an hour), rounded up so the tab never shows 0:00 while time remains. */
export const formatCountdown = (ms: number): string => {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  return h > 0 ? `${h}:${pad(m)}:${pad(total % 60)}` : `${pad(m)}:${pad(total % 60)}`
}

/** The tab title, with the countdown in front while a session is running (`remainingMs` undefined = not running). */
export const formatTabTitle = (title: string, remainingMs: number | undefined): string =>
  remainingMs === undefined ? title : `${formatCountdown(remainingMs)} · ${title}`

/** First letter or digit of the title (any script), uppercased; "•" if there is none. */
export const tabLetter = (title: string): string => {
  const m = title.match(/[\p{L}\p{N}]/u)
  return m ? m[0].toUpperCase() : '•'
}

/** Curated tab glyphs (ids map to lucide icons in the extension) and the tile colours they sit on. */
export const TAB_GLYPHS = [
  'leaf',
  'moon',
  'sun',
  'cloud',
  'sparkles',
  'star',
  'heart',
  'coffee',
  'book-open',
  'feather',
  'flame',
  'mountain',
  'droplet',
  'zap',
  'compass',
  'anchor',
  'flower',
  'tree-pine',
  'pencil',
  'camera',
  'house',
  'target',
  'bird',
  'gem',
] as const
export type TabGlyph = (typeof TAB_GLYPHS)[number]

export const TAB_TILE_COLORS = ['sage', 'night', 'sand', 'sky', 'rose', 'lilac'] as const
export type TabTileColor = (typeof TAB_TILE_COLORS)[number]

/** Curated, calm emoji offered beside free typing. */
export const TAB_EMOJI_PALETTE = ['🌙', '🌿', '🍃', '🌸', '🌊', '⛰️', '☁️', '☀️', '✨', '🔥', '☕', '📖', '🪴', '🕊️', '🪷', '🌲'] as const
