import type { WidgetId } from './types'

/**
 * Free placement of widgets on the page canvas.
 *
 * A placement stores position as a fraction of the available travel (0 = flush
 * left/top, 1 = flush right/bottom), so a widget keeps its place relative to
 * the edges when the window is resized. Size is in pixels. All geometry is
 * pure: the UI measures the canvas and the central "focus" area and passes
 * them in, which is why a widget can never be placed over the clock, search
 * and shortcuts.
 */

export type Rect = { x: number; y: number; w: number; h: number }
export type Size = { w: number; h: number }
/** `h` is absent while the widget sizes itself to its content. */
export type Placement = { fx: number; fy: number; w: number; h?: number }
export type Placements = Record<string, Placement>

export const SIZE_LIMITS = { minW: 240, maxW: 560, minH: 140 } as const
/** A Website widget may be shrunk this far, where it shows only the site's icon. */
export const ICON_SIZE = 72
/** Widest a widget may be: the old fixed limit, or 70% of the canvas when that is larger (full-screen canvas). */
export const maxWidth = (canvas: Size): number => Math.min(canvas.w, Math.max(SIZE_LIMITS.maxW, Math.round(canvas.w * 0.7)))
/** Breathing room kept between a widget and the focus area. */
export const ZONE_MARGIN = 16
/** How far (px) a widget is nudged to stop overlapping another widget; further than that it may overlap. */
export const SOFT_REACH = 96
/** Width a widget gets when it has not been sized: pinning, dropping from the picker and "Reset position" all use it. */
export const DEFAULT_WIDGET_WIDTH = 320
/** Narrowest window (px) that shows the widget canvas; below it widgets open from the dock. */
export const CANVAS_MIN_WIDTH = 700

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi))

export const inflate = (r: Rect, m: number): Rect => ({ x: r.x - m, y: r.y - m, w: r.w + 2 * m, h: r.h + 2 * m })

/** True when the rectangles share area (touching edges do not count). */
export const intersects = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** Keeps a size within the widget limits and the canvas. `h` stays undefined for auto height. */
export const clampSize = (w: number, h: number | undefined, canvas: Size, min?: Partial<Size>): { w: number; h?: number } => ({
  w: clamp(w, Math.min(min?.w ?? SIZE_LIMITS.minW, canvas.w), maxWidth(canvas)),
  ...(h === undefined ? {} : { h: clamp(h, Math.min(min?.h ?? SIZE_LIMITS.minH, canvas.h), canvas.h) }),
})

export const clampToCanvas = (r: Rect, canvas: Size): Rect => ({
  ...r,
  x: clamp(r.x, 0, canvas.w - r.w),
  y: clamp(r.y, 0, canvas.h - r.h),
})

/**
 * Moves a rectangle out of the focus zone by the shortest way that stays on
 * the canvas. If no side has room (a tiny window) it returns the closest fit.
 */
export const avoidZone = (r: Rect, zone: Rect, canvas: Size): Rect => {
  if (!intersects(r, zone)) return r
  const options: Rect[] = [
    { ...r, x: zone.x - r.w }, // left of the zone
    { ...r, x: zone.x + zone.w }, // right
    { ...r, y: zone.y - r.h }, // above
    { ...r, y: zone.y + zone.h }, // below
  ]
  const fits = (o: Rect) => o.x >= 0 && o.y >= 0 && o.x + o.w <= canvas.w && o.y + o.h <= canvas.h
  const cost = (o: Rect) => Math.abs(o.x - r.x) + Math.abs(o.y - r.y)
  const pool = options.filter(fits)
  const best = (pool.length ? pool : options).reduce((a, b) => (cost(b) < cost(a) ? b : a))
  return clampToCanvas(best, canvas)
}

/**
 * When a widget is too wide to fit beside a zone, narrows it (down to the
 * minimum width) to fit in the space to its left or right. Undefined if even
 * the narrowest widget does not fit anywhere.
 */
const narrowedBeside = (r: Rect, zones: readonly Rect[], canvas: Size): Rect | undefined => {
  const minW = Math.min(SIZE_LIMITS.minW, canvas.w)
  const clear = (c: Rect) => !zones.some((z) => intersects(c, z))
  let best: Rect | undefined
  let bestCost = Infinity
  for (const z of zones) {
    const sides = [
      { room: z.x, left: 0 }, // between the canvas edge and the zone
      { room: canvas.w - (z.x + z.w), left: z.x + z.w },
    ]
    for (const { room, left } of sides) {
      if (room < minW) continue
      const w = Math.min(r.w, room)
      const c = clampToCanvas({ ...r, w, x: Math.min(Math.max(r.x, left), left + room - w) }, canvas)
      const cost = Math.abs(c.x - r.x) + (r.w - w)
      if (clear(c) && cost < bestCost) {
        best = c
        bestCost = cost
      }
    }
  }
  return best
}

/**
 * Where a widget is allowed to be: on the canvas and outside every (inflated)
 * zone.
 *
 * `hard` zones are never entered while there is any room (the focus area:
 * clock, search, shortcuts). `soft` zones are avoided too (other widgets), but
 * only when that is possible without breaking a hard one, so a crowded canvas
 * overlaps widgets rather than the clock.
 *
 * Candidate positions line the widget up against each zone's edges (keeping
 * its own coordinate on the other axis) and the nearest one that clears
 * everything wins. Pushing out of one zone at a time can ping-pong between
 * two, so all zones are considered together. If a widget is too wide for the
 * space beside a hard zone it is narrowed to fit. With no room at all (a tiny
 * window) the closest single-zone push is returned.
 */
export const resolveRect = (
  r: Rect,
  hard: readonly Rect[],
  canvas: Size,
  soft: readonly Rect[] = [],
  softReach: number = SOFT_REACH,
): Rect => {
  const start = clampToCanvas(r, canvas)
  const hardZones = hard.map((z) => inflate(z, ZONE_MARGIN))
  const softZones = soft.map((z) => inflate(z, ZONE_MARGIN))

  const search = (blocked: Rect[]): { rect: Rect; cost: number } | undefined => {
    const free = (c: Rect) =>
      c.x >= 0 && c.y >= 0 && c.x + c.w <= canvas.w && c.y + c.h <= canvas.h && !blocked.some((z) => intersects(c, z))
    if (free(start)) return { rect: start, cost: 0 }
    const xs = [start.x, ...blocked.flatMap((z) => [z.x - start.w, z.x + z.w])]
    const ys = [start.y, ...blocked.flatMap((z) => [z.y - start.h, z.y + z.h])]
    let best: Rect | undefined
    let bestCost = Infinity
    for (const x of xs) {
      for (const y of ys) {
        const c = { ...start, x, y }
        const cost = Math.abs(x - start.x) + Math.abs(y - start.y)
        if (cost < bestCost && free(c)) {
          best = c
          bestCost = cost
        }
      }
    }
    return best ? { rect: best, cost: bestCost } : undefined
  }

  // Nudge clear of other widgets only when that is a short step; otherwise leave the widget where it was put.
  const clearOfAll = search([...hardZones, ...softZones])
  if (clearOfAll && clearOfAll.cost <= softReach) return clearOfAll.rect
  const found = search(hardZones)?.rect ?? narrowedBeside(start, hardZones, canvas)
  if (found) return found
  const hit = hardZones.find((z) => intersects(start, z))
  return hit ? avoidZone(start, hit, canvas) : start
}

/**
 * Where a widget lands when it is dropped: never in a hard zone, and never over another widget while any free
 * spot exists (the nearest one, however far). Only the dropped widget moves; the others stay put, so there is no
 * chain reaction. Crowded canvases fall back to avoiding the hard zones only.
 */
export const resolveDrop = (r: Rect, hard: readonly Rect[], canvas: Size, soft: readonly Rect[] = []): Rect =>
  resolveRect(r, hard, canvas, soft, Infinity)

/** `measuredH` is the widget's natural height, used while the placement has no fixed height. */
export const toRect = (p: Placement, canvas: Size, measuredH: number, min?: Partial<Size>): Rect => {
  const { w, h: fixed } = clampSize(p.w, p.h, canvas, min)
  const h = Math.min(fixed ?? measuredH, canvas.h)
  return { x: clamp(p.fx, 0, 1) * Math.max(0, canvas.w - w), y: clamp(p.fy, 0, 1) * Math.max(0, canvas.h - h), w, h }
}

export const fromRect = (r: Rect, canvas: Size, autoHeight: boolean): Placement => {
  const travelX = canvas.w - r.w
  const travelY = canvas.h - r.h
  return {
    fx: travelX > 0 ? clamp(r.x / travelX, 0, 1) : 0,
    fy: travelY > 0 ? clamp(r.y / travelY, 0, 1) : 0,
    w: r.w,
    ...(autoHeight ? {} : { h: r.h }),
  }
}

export type ResizeHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'
export const RESIZE_HANDLES: readonly ResizeHandle[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']

/**
 * New extent of one axis. The edge(s) being dragged move by `d`; the opposite edge stays put. The length is
 * kept within [minLen, maxLen] (the minimum wins) and the moving edge within [boundLo, boundHi].
 * Undefined when the minimum length no longer fits inside the bounds.
 */
const resizeAxis = (
  lo: number,
  hi: number,
  d: number,
  moves: 'lo' | 'hi' | 'both' | undefined,
  [minLen, maxLen]: [number, number],
  [boundLo, boundHi]: [number, number],
): [number, number] | undefined => {
  if (!moves) return [lo, hi]
  let nl = lo
  let nh = hi
  if (moves !== 'lo') {
    nh = Math.max(Math.min(hi + d, boundHi, lo + maxLen), lo + minLen)
    if (nh > boundHi) return undefined
  } else {
    nl = Math.min(Math.max(lo + d, boundLo, hi - maxLen), hi - minLen)
    if (nl < boundLo) return undefined
  }
  return [nl, nh]
}

/**
 * Resizes from any of the eight handles. The edges being dragged move by (dx, dy); the opposite edges stay
 * put, so dragging the left or top edge moves the origin. Size is held to the widget limits (the minimum
 * pins the opposite edge), the canvas, and the zones (`hard` and `soft` alike: never entered while growing
 * toward them). If a corner cannot move on both axes without entering a zone, it moves on the axis that can.
 * Zones the widget already overlaps are ignored, so an overlapped widget can still be resized.
 */
export const resizeRectFrom = (
  handle: ResizeHandle,
  start: Rect,
  delta: { dx: number; dy: number },
  zones: readonly Rect[],
  canvas: Size,
  /** The widget's own smallest size (a calculator needs room for its keys); defaults to the shared limits. */
  min?: Partial<Size>,
): Rect => {
  const west = handle.includes('w')
  const east = handle.includes('e')
  const north = handle.includes('n')
  const south = handle.includes('s')
  const inflated = zones.map((z) => inflate(z, ZONE_MARGIN)).filter((z) => !intersects(start, z))
  const lenX: [number, number] = [Math.min(min?.w ?? SIZE_LIMITS.minW, canvas.w), maxWidth(canvas)]
  const lenY: [number, number] = [Math.min(min?.h ?? SIZE_LIMITS.minH, canvas.h), canvas.h]

  // Bounds along each axis from the zones that share the widget's row (for x) or column (for y).
  const boundsX: [number, number] = [0, canvas.w]
  const boundsY: [number, number] = [0, canvas.h]
  for (const z of inflated) {
    if (start.y < z.y + z.h && z.y < start.y + start.h) {
      if (start.x + start.w <= z.x) boundsX[1] = Math.min(boundsX[1], z.x)
      if (z.x + z.w <= start.x) boundsX[0] = Math.max(boundsX[0], z.x + z.w)
    }
    if (start.x < z.x + z.w && z.x < start.x + start.w) {
      if (start.y + start.h <= z.y) boundsY[1] = Math.min(boundsY[1], z.y)
      if (z.y + z.h <= start.y) boundsY[0] = Math.max(boundsY[0], z.y + z.h)
    }
  }

  const attempt = (horizontal: boolean, vertical: boolean): Rect | undefined => {
    const x = resizeAxis(
      start.x,
      start.x + start.w,
      delta.dx,
      horizontal ? (west ? 'lo' : east ? 'hi' : undefined) : undefined,
      lenX,
      boundsX,
    )
    const y = resizeAxis(
      start.y,
      start.y + start.h,
      delta.dy,
      vertical ? (north ? 'lo' : south ? 'hi' : undefined) : undefined,
      lenY,
      boundsY,
    )
    if (!x || !y) return undefined
    const r = { x: x[0], y: y[0], w: x[1] - x[0], h: y[1] - y[0] }
    return inflated.some((z) => intersects(r, z)) ? undefined : r
  }
  return attempt(true, true) ?? attempt(true, false) ?? attempt(false, true) ?? start
}

/** Resizes from the bottom-right corner (top-left stays fixed) to the wanted size. */
export const resizeRect = (start: Rect, want: Size, zones: readonly Rect[], canvas: Size): Rect =>
  resizeRectFrom('se', start, { dx: want.w - start.w, dy: want.h - start.h }, zones, canvas)

/** Placements only matter for widgets that are still on the page. */
export const prunePlacements = (placements: Placements, onPage: readonly WidgetId[]): Placements =>
  Object.fromEntries(Object.entries(placements).filter(([id]) => (onPage as readonly string[]).includes(id)))

const clearOf = (c: Rect, blocked: readonly Rect[], canvas: Size) =>
  c.x >= 0 && c.y >= 0 && c.x + c.w <= canvas.w && c.y + c.h <= canvas.h && !blocked.some((z) => intersects(c, z))

/** Area two rectangles share. */
const overlapArea = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

/**
 * Default spot for a widget that has not been placed yet: the first free place down the right edge, then
 * the left edge, then anywhere else on the page (right to left), clear of the hard zones (focus area) and the
 * soft ones (other widgets). When nothing is free it takes the spot clear of the hard zones that covers the
 * least of the other widgets, so a crowded page overlaps as little as possible. The user can then drag it anywhere.
 */
export const autoPlace = (size: Size, hard: readonly Rect[], soft: readonly Rect[], canvas: Size): Rect => {
  const hardBlocked = hard.map((z) => inflate(z, ZONE_MARGIN))
  const blocked = [...hardBlocked, ...soft.map((z) => inflate(z, ZONE_MARGIN))]
  const maxX = Math.max(0, canvas.w - size.w)
  const xs = [maxX, 0]
  for (let x = maxX - 16; x > 0; x -= 16) xs.push(x)
  let best: Rect | undefined
  let bestCover = Infinity
  for (const x of xs) {
    for (let y = 0; y + size.h <= canvas.h; y += 8) {
      const c = { x, y, ...size }
      if (clearOf(c, blocked, canvas)) return c
      if (!clearOf(c, hardBlocked, canvas)) continue
      const cover = soft.reduce((sum, r) => sum + overlapArea(c, r), 0)
      if (cover < bestCover) {
        bestCover = cover
        best = c
      }
    }
  }
  // Nothing clear of the focus area either (a tiny window): the caller hands it to the dock.
  return best ?? resolveRect({ x: maxX, y: 0, ...size }, hard, canvas)
}

/**
 * A spot for `r` clear of the hard zones AND every other widget, as near to `r` as possible; null when the
 * canvas has no such room (a crowded or small window). Widgets never end up stacked on each other.
 */
export const findClearSpot = (r: Rect, hard: readonly Rect[], soft: readonly Rect[], canvas: Size): Rect | null => {
  const rect = resolveRect(r, hard, canvas, soft, Infinity)
  const bad = [...hard.map((z) => inflate(z, ZONE_MARGIN)), ...soft]
  return bad.some((z) => overlapArea(rect, z) > 16) ? null : rect
}

export const ARRANGE_GAP = 16

/**
 * Tidies widgets: packs them from the top-left in reading order of where they are now, each into the first
 * free spot (beside or below what is already placed), never over the hard zones (clock, search, dock).
 * Sizes are kept. A widget that fits nowhere keeps the closest spot clear of the zones and may overlap.
 */
export const arrangeRects = (
  items: readonly { id: string; rect: Rect }[],
  hard: readonly Rect[],
  canvas: Size,
  gap: number = ARRANGE_GAP,
): Record<string, Rect> => {
  const zones = hard.map((z) => inflate(z, ZONE_MARGIN))
  const band = 140
  const order = [...items].sort((a, b) => Math.round(a.rect.y / band) - Math.round(b.rect.y / band) || a.rect.x - b.rect.x)
  const placed: Rect[] = []
  const out: Record<string, Rect> = {}
  for (const { id, rect } of order) {
    const { w, h } = rect
    const xs = new Set<number>([0, canvas.w - w])
    const ys = new Set<number>([0])
    for (const z of zones) {
      xs.add(z.x + z.w)
      xs.add(z.x - w)
      ys.add(z.y + z.h)
    }
    for (const p of placed) {
      xs.add(p.x + p.w + gap)
      xs.add(p.x - gap - w)
      ys.add(p.y + p.h + gap)
    }
    const cands: Rect[] = []
    for (const y of ys) for (const x of xs) cands.push({ x, y, w, h })
    cands.sort((a, b) => a.y - b.y || a.x - b.x)
    const fit = cands.find((c) => clearOf(c, zones, canvas) && !placed.some((p) => intersects(c, inflate(p, gap - 1))))
    const r = fit ?? resolveRect({ x: 0, y: 0, w, h }, hard, canvas)
    placed.push(r)
    out[id] = r
  }
  return out
}
