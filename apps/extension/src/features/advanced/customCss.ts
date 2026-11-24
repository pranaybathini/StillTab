import { sanitizeCss } from '@stilltab/core'

const ID = 'st-custom-css'

/**
 * Applies the user's stylesheet through one <style> element, appended last so it wins ties.
 * Text goes in as `textContent` (never parsed as HTML) and is sanitized again here, so
 * whatever reaches this function can only restyle the page, never load anything.
 */
export const applyCustomCss = (css: string): void => {
  const safe = sanitizeCss(css).css
  let el = document.getElementById(ID) as HTMLStyleElement | null
  if (!safe.trim()) return void el?.remove()
  if (!el) {
    el = document.createElement('style')
    el.id = ID
    document.head.append(el)
  }
  if (el.textContent !== safe) el.textContent = safe
}
