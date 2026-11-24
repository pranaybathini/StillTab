import { tabLetter, type TabGlyph, type TabIcon, type TabTileColor } from '@stilltab/core'
import { glyphDataUrl } from './tabGlyphs'

const SIZE = 64
const INK = '#f1f2ee'
const NIGHT = '#1a1d1f'
const ACCENT = '#b5cf8f'

const canvasFor = () => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  return { canvas, ctx: canvas.getContext('2d')! }
}

const tile = (ctx: CanvasRenderingContext2D, fill: string) => {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.roundRect(2, 2, SIZE - 4, SIZE - 4, 16)
  ctx.fill()
}

const FONT = '-apple-system, BlinkMacSystemFont, system-ui, sans-serif'

export type TabIconSpec = {
  kind: Exclude<TabIcon, 'default'>
  emoji: string
  glyph: TabGlyph
  tileColor: TabTileColor
  title: string
  now: Date
  hour12: boolean
}

/** Draws the icon to a PNG data URL. Runs only in the page; nothing is fetched. */
export const renderTabIcon = ({ kind, emoji, glyph, tileColor, title, now, hour12 }: TabIconSpec): string => {
  // Glyphs stay vector: the browser rasterises the SVG at whatever size the tab strip needs.
  if (kind === 'glyph') return glyphDataUrl(glyph, tileColor)
  const { canvas, ctx } = canvasFor()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (kind === 'emoji') {
    ctx.font = `48px ${FONT}`
    ctx.fillText(emoji, SIZE / 2, SIZE / 2 + 3)
  } else if (kind === 'letter') {
    tile(ctx, ACCENT)
    ctx.fillStyle = NIGHT
    ctx.font = `700 40px ${FONT}`
    ctx.fillText(tabLetter(title), SIZE / 2, SIZE / 2 + 2)
  } else {
    // Hours over minutes: legible at 16px, which a single "14:05" line is not.
    tile(ctx, NIGHT)
    const h = hour12 ? now.getHours() % 12 || 12 : now.getHours()
    ctx.font = `700 29px ${FONT}`
    ctx.fillStyle = INK
    ctx.fillText(String(h).padStart(2, '0'), SIZE / 2, 21)
    ctx.fillStyle = ACCENT
    ctx.fillText(String(now.getMinutes()).padStart(2, '0'), SIZE / 2, 47)
  }
  return canvas.toDataURL('image/png')
}

const ID = 'st-tab-icon'
const ICON_LINKS = 'link[rel~="icon"], link[rel="shortcut icon"]'

/** The page's own icon links, taken out while ours is shown and put back after. */
let parked: HTMLLinkElement[] = []

/**
 * Points the tab icon at `href`, or back at the page's own icon when undefined.
 * Chrome keeps the page's static `<link rel="icon">` and ignores a second one added beside it, so
 * the original links are parked while ours is in the document (the cause of "my emoji never shows").
 */
export const setTabIcon = (href: string | undefined): void => {
  const ours = document.getElementById(ID) as HTMLLinkElement | null
  if (href === undefined) {
    ours?.remove()
    for (const l of parked) if (!l.isConnected) document.head.append(l)
    parked = []
    return
  }
  for (const l of document.head.querySelectorAll<HTMLLinkElement>(ICON_LINKS)) {
    if (l.id === ID) continue
    parked.push(l)
    l.remove()
  }
  if (ours) {
    if (ours.href !== href) {
      ours.href = href
      ours.type = href.startsWith('data:image/svg') ? 'image/svg+xml' : 'image/png'
    }
    return
  }
  document.head.append(
    Object.assign(document.createElement('link'), {
      id: ID,
      rel: 'icon',
      type: href.startsWith('data:image/svg') ? 'image/svg+xml' : 'image/png',
      href,
    }),
  )
}
