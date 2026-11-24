/**
 * The site's own icon, served by the browser itself from its local icon cache
 * (the extension `_favicon` API, needs the "favicon" permission). Nothing is
 * requested from a third party, and it works offline.
 *
 * Returns null when not running as an extension (for example the plain web
 * build), so callers fall back to a letter tile instead of calling out.
 */
type ExtensionRuntime = { runtime?: { id?: string; getURL: (path: string) => string } }

export const faviconUrl = (pageUrl: string, size = 64): string | null => {
  const runtime = (globalThis as { chrome?: ExtensionRuntime }).chrome?.runtime
  if (!runtime?.id) return null
  const u = new URL(runtime.getURL('/_favicon/'))
  u.searchParams.set('pageUrl', pageUrl)
  u.searchParams.set('size', String(size))
  return u.toString()
}

/**
 * For a site the browser has no icon for, `_favicon` returns a generic globe
 * rather than an error. To tell them apart we compare against the globe it
 * returns for a site that cannot exist.
 */
const REFERENCE_SITE = 'https://placeholder.invalid/'
const SAMPLE = 24

const pixels = (img: CanvasImageSource): Uint8ClampedArray | null => {
  const ctx = Object.assign(document.createElement('canvas'), { width: SAMPLE, height: SAMPLE }).getContext('2d', {
    willReadFrequently: true,
  })
  if (!ctx) return null
  ctx.drawImage(img, 0, 0, SAMPLE, SAMPLE)
  return ctx.getImageData(0, 0, SAMPLE, SAMPLE).data
}

let reference: Promise<Uint8ClampedArray | null> | undefined
const referencePixels = (size: number) =>
  (reference ??= new Promise((resolve) => {
    const src = faviconUrl(REFERENCE_SITE, size)
    if (!src) return resolve(null)
    const img = new Image()
    img.onload = () => resolve(pixels(img))
    img.onerror = () => resolve(null)
    img.src = src
  }))

/** True when `img` (already loaded from `faviconUrl`) is the browser's generic placeholder. */
export const isPlaceholderFavicon = async (img: HTMLImageElement, size = 64): Promise<boolean> => {
  try {
    const [a, b] = [pixels(img), await referencePixels(size)]
    if (!a || !b) return false
    let diff = 0
    for (let i = 0; i < a.length; i++) diff += Math.abs(a[i] - b[i])
    return diff / a.length < 3
  } catch {
    return false
  }
}
