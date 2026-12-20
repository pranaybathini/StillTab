import type { Rect } from '@stilltab/core'

const paints = (cs: CSSStyleDeclaration) =>
  parseFloat(cs.borderTopWidth) > 0 ||
  parseFloat(cs.borderLeftWidth) > 0 ||
  (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') ||
  cs.boxShadow !== 'none'

/**
 * The box that actually holds visible content inside `root`: the union of its leaf elements (text, icons,
 * inputs) and of any element that paints a border, fill or shadow. A full-width wrapper around a narrow clock
 * therefore does not count, so widgets may sit beside it. Falls back to the root's own box when nothing is found.
 * Rectangles are viewport-relative (like getBoundingClientRect).
 */
export function contentBounds(root: HTMLElement): DOMRect | Rect {
  return visibleBounds(root) ?? root.getBoundingClientRect()
}

/** Like `contentBounds`, but null when nothing visible is inside (an empty top bar, a screen with the clock off). */
export function visibleBounds(root: HTMLElement): Rect | null {
  let l = Infinity
  let t = Infinity
  let r = -Infinity
  let b = -Infinity
  const add = (el: Element) => {
    const box = el.getBoundingClientRect()
    // Screen-reader-only text is 1px: it is not something a widget could cover.
    if (box.width <= 2 || box.height <= 2) return
    l = Math.min(l, box.left)
    t = Math.min(t, box.top)
    r = Math.max(r, box.right)
    b = Math.max(b, box.bottom)
  }
  // The root counts too when it draws itself (the search pill), or its padding would be left unprotected.
  if (paints(getComputedStyle(root))) add(root)
  for (const el of root.querySelectorAll('*')) {
    // The picker and open sheets float above the canvas and never reserve space.
    if (el.closest('[data-canvas-overlay]')) continue
    if (el.closest('[aria-hidden="true"]') && !el.matches('svg, svg *')) continue
    if (el.childElementCount === 0 || paints(getComputedStyle(el))) add(el)
  }
  if (!Number.isFinite(l)) return null
  return { x: l, y: t, w: r - l, h: b - t }
}
