import { describe, expect, it } from 'vitest'
import {
  findClearSpot,
  arrangeRects,
  autoPlace,
  avoidZone,
  clampSize,
  clampToCanvas,
  fromRect,
  intersects,
  prunePlacements,
  maxWidth,
  resizeRect,
  resizeRectFrom,
  type ResizeHandle,
  resolveRect,
  resolveDrop,
  DEFAULT_WIDGET_WIDTH,
  toRect,
  SIZE_LIMITS,
  ZONE_MARGIN,
  RESIZE_HANDLES,
  inflate,
  type Rect,
} from './placement'

const canvas = { w: 1400, h: 800 }
const zone: Rect = { x: 400, y: 200, w: 600, h: 400 } // the focus area, centred
const card = (x: number, y: number, w = 300, h = 200): Rect => ({ x, y, w, h })

describe('intersects', () => {
  it('detects overlap but not touching edges', () => {
    expect(intersects(card(0, 0), card(299, 0))).toBe(true)
    expect(intersects(card(0, 0), card(300, 0))).toBe(false)
  })
})

describe('clampToCanvas', () => {
  it('keeps a rectangle fully on the canvas', () => {
    expect(clampToCanvas(card(-50, -50), canvas)).toMatchObject({ x: 0, y: 0 })
    expect(clampToCanvas(card(1300, 700), canvas)).toMatchObject({ x: 1100, y: 600 })
  })
})

describe('clampSize', () => {
  it('applies the widget limits', () => {
    expect(clampSize(10, 10, canvas)).toEqual({ w: SIZE_LIMITS.minW, h: SIZE_LIMITS.minH })
    expect(clampSize(5000, 5000, canvas)).toEqual({ w: maxWidth(canvas), h: canvas.h })
  })
  it('leaves auto height alone', () => expect(clampSize(300, undefined, canvas)).toEqual({ w: 300 }))
  it('never exceeds a tiny canvas', () => expect(clampSize(300, 300, { w: 200, h: 100 })).toEqual({ w: 200, h: 100 }))
})

describe('avoidZone', () => {
  it('leaves a clear rectangle alone', () => {
    const r = card(20, 20)
    expect(avoidZone(r, zone, canvas)).toBe(r)
  })

  it('pushes a rectangle overlapping the left edge of the zone to the left', () => {
    const out = avoidZone(card(300, 300), zone, canvas)
    expect(out.x + out.w).toBeLessThanOrEqual(zone.x)
    expect(out.y).toBe(300)
  })

  it('pushes a rectangle overlapping the right edge to the right', () => {
    const out = avoidZone(card(900, 300), zone, canvas)
    expect(out.x).toBeGreaterThanOrEqual(zone.x + zone.w)
  })

  it('pushes a rectangle sitting near the top edge up when that is shortest', () => {
    const out = avoidZone(card(600, 100, 300, 150), { ...zone, y: 220 }, canvas)
    expect(out.y + out.h).toBeLessThanOrEqual(220)
  })

  it('never leaves the canvas, and never overlaps when a side has room', () => {
    for (let x = 0; x <= 1100; x += 50) {
      for (let y = 0; y <= 600; y += 50) {
        const out = avoidZone(card(x, y), zone, canvas)
        expect(intersects(out, zone)).toBe(false)
        expect(out.x).toBeGreaterThanOrEqual(0)
        expect(out.x + out.w).toBeLessThanOrEqual(canvas.w)
        expect(out.y).toBeGreaterThanOrEqual(0)
        expect(out.y + out.h).toBeLessThanOrEqual(canvas.h)
      }
    }
  })

  it('returns the closest fit instead of throwing when nothing has room', () => {
    const tiny = { w: 500, h: 300 }
    const full: Rect = { x: 0, y: 0, w: 500, h: 300 }
    expect(() => avoidZone(card(100, 50, 300, 200), full, tiny)).not.toThrow()
  })
})

describe('resolveRect', () => {
  it('applies the margin around the zone', () => {
    const out = resolveRect(card(zone.x - 100, 300), [zone], canvas)
    expect(out.x + out.w).toBeLessThanOrEqual(zone.x - ZONE_MARGIN)
  })
  it('works without a zone', () => expect(resolveRect(card(-5, -5), [], canvas)).toMatchObject({ x: 0, y: 0 }))
})

describe('several zones', () => {
  const column = card(1100, 100, 300, 300) // a widget that stays in a right-hand column

  it('avoids the focus area and a column widget together', () => {
    const out = resolveRect(card(1000, 120, 300, 120), [zone, column], canvas)
    expect(intersects(out, zone)).toBe(false)
    expect(intersects(out, column)).toBe(false)
  })

  it('finds the one free gap instead of bouncing between two zones', () => {
    // A tall widget dropped between the focus area and a column widget: only the far left is clear.
    const tall = card(1000, 0, 300, 800)
    const out = resolveRect(tall, [zone, { x: 1100, y: 100, w: 300, h: 300 }], canvas)
    expect(intersects(out, zone)).toBe(false)
    expect(intersects(out, { x: 1100, y: 100, w: 300, h: 300 })).toBe(false)
    expect(out.x + out.w).toBeLessThanOrEqual(zone.x - ZONE_MARGIN)
  })

  it('overlaps a soft zone rather than the focus area when the canvas is crowded', () => {
    const other = card(0, 0, 340, 800) // fills the only free gap on the left
    const tall = card(1000, 0, 300, 800)
    const out = resolveRect(tall, [zone], canvas, [other, column])
    expect(intersects(out, zone)).toBe(false)
  })

  it('nudges clear of another widget when that is a short step', () => {
    const other = card(0, 0, 300, 300)
    const out = resolveRect(card(40, 280, 240, 150), [zone], canvas, [other])
    expect(intersects(out, other)).toBe(false)
    expect(intersects(out, zone)).toBe(false)
    expect(out.y).toBeLessThan(280 + 96)
  })

  it('stays where it was dropped, overlapping a widget, rather than jumping across the page', () => {
    const other = card(0, 0, 340, 800) // a tall widget down the whole left edge
    const dropped = card(60, 300, 300, 200)
    const out = resolveRect(dropped, [zone], canvas, [other])
    expect(out).toEqual(dropped)
  })

  it('does not push a widget into a second zone it was clear of', () => {
    const r = card(20, 20)
    expect(resolveRect(r, [zone, column], canvas)).toEqual(r)
  })

  it('stops resizing at a column widget in the same row', () => {
    const wide = card(760, 120, 240, 150)
    const out = resizeRect(wide, { w: 560, h: 150 }, [column], canvas)
    expect(out.x + out.w).toBeLessThanOrEqual(column.x - ZONE_MARGIN)
  })

  it('ignores zones that are not in the way', () => {
    const out = resizeRect(card(40, 600, 300, 150), { w: 500, h: 190 }, [column], canvas)
    expect(out).toMatchObject({ w: 500, h: 190 })
  })
})

describe('narrow windows', () => {
  const small = { w: 1220, h: 700 }
  const focus: Rect = { x: 274, y: 150, w: 672, h: 400 }

  it('narrows a widget to the space beside the focus area instead of covering it', () => {
    const out = resolveRect(card(900, 300, 300, 200), [focus], small)
    expect(intersects(out, focus)).toBe(false)
    expect(out.w).toBeGreaterThanOrEqual(SIZE_LIMITS.minW)
    expect(out.w).toBeLessThan(300)
    expect(out.x + out.w).toBeLessThanOrEqual(small.w)
  })

  it('keeps full width when there is room', () => {
    expect(resolveRect(card(20, 20, 300, 200), [focus], { w: 1600, h: 700 }).w).toBe(300)
  })

  it('works from the left side too', () => {
    const out = resolveRect(card(100, 300, 300, 200), [focus], small)
    expect(intersects(out, focus)).toBe(false)
    expect(out.x).toBeGreaterThanOrEqual(0)
  })

  it('gives up gracefully when even the narrowest widget cannot fit', () => {
    const none: Rect = { x: 100, y: 0, w: 800, h: 700 }
    expect(() => resolveRect(card(50, 50, 300, 200), [none], { w: 1000, h: 700 })).not.toThrow()
  })
})

describe('toRect / fromRect', () => {
  it('round-trips a position', () => {
    const r = card(250, 120)
    const p = fromRect(r, canvas, true)
    expect(p.h).toBeUndefined()
    expect(toRect(p, canvas, r.h)).toEqual(r)
  })

  it('keeps a fixed height when one was set', () => {
    const p = fromRect(card(10, 10, 320, 400), canvas, false)
    expect(toRect(p, canvas, 150).h).toBe(400)
  })

  it('keeps its place relative to the edges when the window grows', () => {
    const flushRight = fromRect(card(canvas.w - 300, 100), canvas, true)
    expect(toRect(flushRight, { w: 2000, h: 900 }, 200).x).toBe(2000 - 300)
  })

  it('is safe on a canvas smaller than the widget', () => {
    expect(toRect({ fx: 1, fy: 1, w: 400 }, { w: 200, h: 100 }, 300)).toEqual({ x: 0, y: 0, w: 200, h: 100 })
    expect(fromRect(card(0, 0, 400, 300), { w: 200, h: 100 }, false)).toMatchObject({ fx: 0, fy: 0 })
  })
})

describe('resizeRect', () => {
  const left = card(40, 250, 300, 200)

  it('grows within limits', () => {
    expect(resizeRect(left, { w: 340, h: 260 }, [zone], canvas)).toMatchObject({ x: 40, y: 250, w: 340, h: 260 })
  })

  it('stops at the widget limits', () => {
    expect(resizeRect(left, { w: 10, h: 10 }, [], canvas)).toMatchObject({ w: SIZE_LIMITS.minW, h: SIZE_LIMITS.minH })
    expect(resizeRect(left, { w: 9000, h: 300 }, [], canvas).w).toBe(maxWidth(canvas))
  })

  it('stops growing at the focus zone from the left', () => {
    const out = resizeRect(left, { w: 560, h: 200 }, [zone], canvas)
    expect(out.x + out.w).toBeLessThanOrEqual(zone.x - ZONE_MARGIN)
    expect(out.w).toBeGreaterThanOrEqual(SIZE_LIMITS.minW)
  })

  it('stops growing down into the zone from above', () => {
    const above = card(500, 20, 300, 140)
    const out = resizeRect(above, { w: 300, h: 500 }, [zone], canvas)
    expect(out.y + out.h).toBeLessThanOrEqual(zone.y - ZONE_MARGIN)
  })

  it('can grow freely on the far side of the zone', () => {
    const right = card(1050, 250, 300, 200)
    expect(resizeRect(right, { w: 340, h: 300 }, [zone], canvas).h).toBe(300)
  })

  it('stops at the canvas edge', () => {
    const out = resizeRect(card(1200, 600, 150, 100), { w: 500, h: 500 }, [], canvas)
    expect(out.x + out.w).toBeLessThanOrEqual(canvas.w)
    expect(out.y + out.h).toBeLessThanOrEqual(canvas.h)
  })
})

describe('maxWidth', () => {
  it('is 70% of a big canvas, never below the old limit, never above the canvas', () => {
    expect(maxWidth({ w: 1400, h: 800 })).toBe(980)
    expect(maxWidth({ w: 600, h: 800 })).toBe(SIZE_LIMITS.maxW)
    expect(maxWidth({ w: 400, h: 800 })).toBe(400)
  })
})

describe('resizeRectFrom', () => {
  // Far from the focus zone, so only limits and the canvas matter.
  const r = card(100, 100, 300, 200)
  const grow = (h: ResizeHandle, dx: number, dy: number, start = r, zones: Rect[] = []) =>
    resizeRectFrom(h, start, { dx, dy }, zones, canvas)

  it('east and south move only the far edge', () => {
    expect(grow('e', 50, 99)).toEqual({ x: 100, y: 100, w: 350, h: 200 })
    expect(grow('s', 99, 40)).toEqual({ x: 100, y: 100, w: 300, h: 240 })
  })

  it('west and north move the origin and keep the opposite edge', () => {
    expect(grow('w', -50, 99)).toEqual({ x: 50, y: 100, w: 350, h: 200 })
    expect(grow('n', 99, -40)).toEqual({ x: 100, y: 60, w: 300, h: 240 })
    expect(grow('w', 30, 0)).toEqual({ x: 130, y: 100, w: 270, h: 200 })
  })

  it('corners combine both axes', () => {
    expect(grow('se', 20, 30)).toEqual({ x: 100, y: 100, w: 320, h: 230 })
    expect(grow('ne', 20, -30)).toEqual({ x: 100, y: 70, w: 320, h: 230 })
    expect(grow('nw', -20, -30)).toEqual({ x: 80, y: 70, w: 320, h: 230 })
    expect(grow('sw', -20, 30)).toEqual({ x: 80, y: 100, w: 320, h: 230 })
  })

  it('every handle keeps the edges it does not drag', () => {
    for (const h of RESIZE_HANDLES) {
      const o = grow(h, h.includes('w') ? -30 : 30, h.includes('n') ? -30 : 30)
      if (!h.includes('w')) expect(o.x).toBe(r.x)
      if (!h.includes('e')) expect(o.x + o.w).toBe(r.x + r.w)
      if (!h.includes('n')) expect(o.y).toBe(r.y)
      if (!h.includes('s')) expect(o.y + o.h).toBe(r.y + r.h)
    }
  })

  it('pins the opposite edge at the minimum size', () => {
    const w = grow('w', 500, 0)
    expect(w).toMatchObject({ w: SIZE_LIMITS.minW, x: 400 - SIZE_LIMITS.minW })
    const n = grow('n', 0, 500)
    expect(n).toMatchObject({ h: SIZE_LIMITS.minH, y: 300 - SIZE_LIMITS.minH })
    const e = grow('e', -500, 0)
    expect(e).toMatchObject({ x: 100, w: SIZE_LIMITS.minW })
    const nw = grow('nw', 500, 500)
    expect(nw).toMatchObject({ w: SIZE_LIMITS.minW, h: SIZE_LIMITS.minH, x: 400 - SIZE_LIMITS.minW, y: 300 - SIZE_LIMITS.minH })
  })

  it('stops at the maximum width, pinning the opposite edge', () => {
    expect(grow('e', 5000, 0).w).toBe(maxWidth(canvas))
    const w = grow('w', -5000, 0, card(700, 100, 300, 200))
    expect(w.w).toBe(maxWidth(canvas))
    expect(w.x + w.w).toBe(1000)
  })

  it('stops at the canvas edges in every direction', () => {
    expect(grow('w', -5000, 0)).toMatchObject({ x: 0, w: 400 })
    expect(grow('n', 0, -5000)).toMatchObject({ y: 0, h: 300 })
    expect(grow('e', 5000, 0).x + grow('e', 5000, 0).w).toBeLessThanOrEqual(canvas.w)
    const se = grow('se', 5000, 5000, card(1000, 500, 300, 200))
    expect(se.x + se.w).toBe(canvas.w)
    expect(se.y + se.h).toBe(canvas.h)
  })

  it('never enters a zone growing toward it, from any side', () => {
    const lim = ZONE_MARGIN
    // Left of the zone, growing east.
    expect(grow('e', 500, 0, card(40, 250, 300, 200), [zone]).x + 300).toBeLessThanOrEqual(zone.x - lim)
    // Right of the zone, growing west.
    const right = card(1050, 250, 300, 200)
    const w = grow('w', -500, 0, right, [zone])
    expect(w.x).toBeGreaterThanOrEqual(zone.x + zone.w + lim)
    expect(w.x + w.w).toBe(1350)
    // Above the zone, growing south.
    const above = card(500, 20, 300, 140)
    expect(grow('s', 0, 500, above, [zone])).toMatchObject({ y: 20 })
    expect(grow('s', 0, 500, above, [zone]).h).toBe(zone.y - lim - 20)
    // Below the zone, growing north.
    const below = card(500, 640, 300, 140)
    const n = grow('n', 0, -500, below, [zone])
    expect(n.y).toBe(zone.y + zone.h + lim)
    expect(n.y + n.h).toBe(780)
  })

  it('a corner that is blocked on one axis still moves on the other', () => {
    const start = card(40, 250, 300, 200)
    const o = grow('se', 500, 100, start, [zone])
    expect(intersects(o, inflate(zone, ZONE_MARGIN))).toBe(false)
    expect(o.h).toBe(300)
    expect(o.x + o.w).toBeLessThanOrEqual(zone.x - ZONE_MARGIN)
  })

  it('ignores a zone that is not in the way, and one the widget already overlaps', () => {
    expect(grow('e', 100, 0, card(40, 700, 300, 90), [zone]).w).toBe(400)
    const overlapping = card(350, 300, 300, 200)
    expect(grow('s', 0, 40, overlapping, [zone]).h).toBe(240)
  })

  it('keeps the start if nothing can move without entering a zone', () => {
    const start = card(40, 250, SIZE_LIMITS.minW, 200) // flush against the zone's margin
    const tight = { ...zone, x: 40 + SIZE_LIMITS.minW + ZONE_MARGIN }
    expect(grow('e', 40, 0, start, [tight])).toEqual(start)
  })

  it('keyboard-sized steps work from each handle', () => {
    for (const h of RESIZE_HANDLES) {
      const o = grow(h, h.includes('w') ? -16 : 16, h.includes('n') ? -16 : 16)
      expect(o.w * o.h).toBeGreaterThan(r.w * r.h)
    }
  })
})

describe('prunePlacements', () => {
  it('keeps only widgets still on the page', () => {
    const p = { tasks: { fx: 0, fy: 0, w: 300 }, focus: { fx: 1, fy: 1, w: 300 } }
    expect(prunePlacements(p, ['tasks'])).toEqual({ tasks: p.tasks })
  })
})

describe('autoPlace', () => {
  const size = { w: 300, h: 200 }

  it('starts at the top right', () => {
    expect(autoPlace(size, [zone], [], canvas)).toMatchObject({ x: canvas.w - 300, y: 0 })
  })

  it('stacks below the widgets already there instead of overlapping them', () => {
    const first = autoPlace(size, [zone], [], canvas)
    const second = autoPlace(size, [zone], [first], canvas)
    expect(intersects(first, second)).toBe(false)
    expect(second.x).toBe(first.x)
    expect(second.y).toBeGreaterThanOrEqual(first.y + first.h)
  })

  it('moves to the left edge when the right is full', () => {
    const right = card(canvas.w - 300, 0, 300, canvas.h)
    expect(autoPlace(size, [zone], [right], canvas).x).toBe(0)
  })

  it('never lands on the focus area, even when everything is full', () => {
    const full = [card(canvas.w - 300, 0, 300, canvas.h), card(0, 0, 300, canvas.h)]
    const out = autoPlace(size, [zone], full, canvas)
    expect(intersects(out, zone)).toBe(false)
  })

  it('stays on the canvas', () => {
    const out = autoPlace({ w: 300, h: 900 }, [zone], [], canvas)
    expect(out.y).toBeGreaterThanOrEqual(0)
    expect(out.x + out.w).toBeLessThanOrEqual(canvas.w)
  })
})

describe('full-screen canvas with several hard zones', () => {
  const full = { w: 1440, h: 900 }
  const focus: Rect = { x: 400, y: 300, w: 640, h: 320 }
  const topBar: Rect = { x: 1300, y: 24, w: 116, h: 36 } // top-right controls
  const dock: Rect = { x: 1000, y: 840, w: 400, h: 40 } // bottom-right dock
  const zones = [focus, topBar, dock]
  const clear = (r: Rect) => zones.every((z) => !intersects(r, z))

  it('a widget dropped on the top bar is moved off it, anywhere else stays put', () => {
    const onBar = resolveRect(card(1200, 10), zones, full)
    expect(clear(onBar)).toBe(true)
    expect(resolveRect(card(0, 0), zones, full)).toMatchObject({ x: 0, y: 0 }) // top-left corner is allowed
    expect(resolveRect(card(1140, 700), zones, full)).toMatchObject({ x: 1140, y: 840 - ZONE_MARGIN - 200 }) // bottom-right, pushed above the dock
  })

  it('reaches the bottom-left corner', () => {
    expect(resolveRect(card(0, 700), zones, full)).toMatchObject({ x: 0, y: 700 })
  })

  it('auto-placement starts clear of every zone', () => {
    const r = autoPlace({ w: 300, h: 200 }, zones, [], full)
    expect(clear(r)).toBe(true)
    expect(r.x + r.w).toBeLessThanOrEqual(full.w)
  })

  it('on a narrow screen the widget goes above or below the focus area instead of beside it', () => {
    const narrow = { w: 720, h: 900 }
    const column: Rect = { x: 40, y: 300, w: 640, h: 320 }
    const r = resolveRect(card(200, 400, 300, 200), [column], narrow)
    expect(intersects(r, column)).toBe(false)
    expect(r.y + r.h <= column.y || r.y >= column.y + column.h).toBe(true)
  })
})

describe('arrangeRects', () => {
  const canvas = { w: 1200, h: 800 }
  const zone = { x: 400, y: 100, w: 400, h: 400 }
  const box = (id: string, w = 300, h = 200) => ({ id, rect: { x: 0, y: 0, w, h } })
  it('packs without overlap and clear of the zone', () => {
    const items = ['a', 'b', 'c', 'd', 'e'].map((id) => box(id))
    const out = arrangeRects(items, [zone], canvas)
    const rects = Object.values(out)
    expect(rects).toHaveLength(5)
    rects.forEach((r, i) => {
      expect(r.x).toBeGreaterThanOrEqual(0)
      expect(r.x + r.w).toBeLessThanOrEqual(canvas.w)
      expect(r.y + r.h).toBeLessThanOrEqual(canvas.h)
      expect(intersects(r, zone)).toBe(false)
      rects.slice(i + 1).forEach((o) => expect(intersects(r, o)).toBe(false))
    })
  })
  it('keeps reading order and sizes', () => {
    const out = arrangeRects(
      [
        { id: 'late', rect: { x: 900, y: 10, w: 300, h: 150 } },
        { id: 'early', rect: { x: 10, y: 10, w: 250, h: 150 } },
      ],
      [],
      canvas,
    )
    expect(out.early).toMatchObject({ x: 0, y: 0, w: 250, h: 150 })
    expect(out.late).toMatchObject({ w: 300, h: 150 })
  })
})

describe('resolveDrop', () => {
  const other = card(40, 40, 320, 240)
  it('moves a widget dropped almost fully on another to the nearest free spot', () => {
    const out = resolveDrop(card(50, 50, 320, 240), [zone], canvas, [other])
    expect(intersects(out, inflate(other, ZONE_MARGIN))).toBe(false)
    expect(intersects(out, inflate(zone, ZONE_MARGIN))).toBe(false)
    expect(out.w).toBe(320)
    expect(out.h).toBe(240)
  })
  it('leaves a widget that is already clear alone', () => {
    const r = card(1050, 40, 320, 240)
    expect(resolveDrop(r, [zone], canvas, [other])).toEqual(r)
  })
  it('only the dropped widget moves: result is deterministic and never overlaps the focus zone', () => {
    const a = resolveDrop(card(60, 60), [zone], canvas, [other])
    expect(resolveDrop(card(60, 60), [zone], canvas, [other])).toEqual(a)
    expect(intersects(a, zone)).toBe(false)
  })
  it('falls back to keeping clear of the focus zone only when the canvas is full', () => {
    const wall = [card(0, 0, 1400, 190), card(0, 610, 1400, 190), card(0, 190, 380, 420), card(1020, 190, 380, 420)]
    const out = resolveDrop(card(500, 300, 300, 200), [zone], canvas, wall)
    expect(intersects(out, zone)).toBe(false)
  })
  it('does not nudge a widget out of a hard zone back into the focus area (keeps hard zone first)', () => {
    const out = resolveDrop(card(500, 300), [zone], canvas, [card(0, 0, 400, 800)])
    expect(intersects(out, zone)).toBe(false)
  })
})

describe('focus area as a hard zone', () => {
  it('pushes a widget dropped on the clock out without changing its size', () => {
    const r = card(600, 300, DEFAULT_WIDGET_WIDTH, 200)
    const out = resolveRect(r, [zone], canvas)
    expect(intersects(out, zone)).toBe(false)
    expect({ w: out.w, h: out.h }).toEqual({ w: DEFAULT_WIDGET_WIDTH, h: 200 })
  })
  it('keeps clear of the focus area, the top bar and the dock together', () => {
    const top = card(1100, 0, 300, 50)
    const dock = card(500, 740, 400, 60)
    const out = resolveRect(card(1000, 20, 300, 200), [zone, top, dock], canvas)
    for (const z of [zone, top, dock]) expect(intersects(out, z)).toBe(false)
  })
  it('a saved layout that overlaps the zone is displayed outside it', () => {
    const saved = toRect({ fx: 0.5, fy: 0.5, w: 300, h: 200 }, canvas, 200)
    expect(intersects(saved, zone)).toBe(true)
    expect(intersects(resolveRect(saved, [zone], canvas), zone)).toBe(false)
  })
  it('autoPlace starts a new widget outside the zone', () => {
    const r = autoPlace({ w: DEFAULT_WIDGET_WIDTH, h: 200 }, [zone], [], canvas)
    expect(intersects(r, zone)).toBe(false)
  })
  it('auto-arrange keeps every widget out of the zone', () => {
    const items = [0, 1, 2, 3].map((i) => ({ id: `w${i}`, rect: card(500, 250, 300, 220) }))
    const out = arrangeRects(items, [zone], canvas)
    for (const r of Object.values(out)) expect(intersects(r, zone)).toBe(false)
  })
})

describe('placement for crowded pages and widget minimums', () => {
  it('finds a free spot away from the edges', async () => {
    const { autoPlace } = await import('./placement')
    const canvas = { w: 1200, h: 400 }
    const r = autoPlace(
      { w: 200, h: 200 },
      [],
      [
        { x: 0, y: 0, w: 300, h: 400 },
        { x: 900, y: 0, w: 300, h: 400 },
      ],
      canvas,
    )
    expect(r.x).toBeGreaterThanOrEqual(316)
    expect(r.x + r.w).toBeLessThanOrEqual(884)
  })
  it('keeps a widget at least its own minimum size', async () => {
    const { resizeRectFrom } = await import('./placement')
    const r = resizeRectFrom('se', { x: 0, y: 0, w: 320, h: 450 }, { dx: -300, dy: -300 }, [], { w: 1200, h: 800 }, { w: 260, h: 420 })
    expect([r.w, r.h]).toEqual([260, 420])
  })
})

describe('findClearSpot', () => {
  const canvas = { w: 1000, h: 600 }
  it('moves a widget off another one, or says there is no room', () => {
    const other = { x: 600, y: 0, w: 380, h: 580 }
    const spot = findClearSpot({ x: 620, y: 20, w: 300, h: 200 }, [], [other], canvas)
    expect(spot).not.toBeNull()
    expect(spot && intersects(spot, other)).toBe(false)
    expect(findClearSpot({ x: 0, y: 0, w: 900, h: 590 }, [], [other], canvas)).toBeNull()
  })
})
