import type { KeyboardEvent, PointerEvent } from 'react'
import {
  clampToCanvas,
  fromRect,
  inflate,
  intersects,
  resizeRectFrom,
  findClearSpot,
  resolveRect,
  ZONE_MARGIN,
  type Rect,
  type ResizeHandle,
  type WidgetId,
} from '@stilltab/core'
import { useWorkspace } from '@/state/store'
import { useCanvas } from './canvasStore'
import { minSizeOf } from '@/features/widgets/registry'
import { screenActions } from '@/features/screens/screenActions'

/**
 * Moving and resizing widgets on the canvas.
 *
 * While the pointer is down the widget follows it freely: position is written straight to the element
 * (a transform, applied once per frame) so React does not re-render on every move. The "keep clear of
 * the focus area" rule is applied when the pointer is released, and the widget glides to the nearest
 * allowed spot rather than being fought over mid-drag.
 */

const DRAG_THRESHOLD_PX = 4
const KEY_STEP = 16
const KEY_STEP_BIG = 64
const SETTLE_MS = 180

const rectOf = (el: HTMLElement): Rect | null => {
  const layer = useCanvas.getState().layer
  if (!layer) return null
  const o = layer.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }
}

/** What a widget keeps clear of: the focus area always (`hard`), other widgets when there is room (`soft`). */
const obstacles = (id: WidgetId) => {
  const { zones, placed } = useCanvas.getState()
  const others = Object.entries(placed).flatMap(([k, r]) => (k === id || !r ? [] : [r]))
  return { hard: zones, soft: others }
}

const isAutoHeight = (id: WidgetId) => useWorkspace.getState().placements[id]?.h === undefined

const commit = (id: WidgetId, rect: Rect, autoHeight: boolean) => {
  useWorkspace.getState().setPlacement(id, fromRect(rect, useCanvas.getState().size, autoHeight))
}

const widgetEl = (handle: Element) => handle.closest<HTMLElement>('[data-widget]')

/** Pointer tracking on `window`, coalesced to one callback per animation frame. */
function track(e: PointerEvent, onMove: (dx: number, dy: number) => void, onEnd: (moved: boolean, cancelled: boolean) => void) {
  const x0 = e.clientX
  const y0 = e.clientY
  let moved = false
  let frame = 0
  let latest: [number, number] = [0, 0]
  const flush = () => {
    frame = 0
    onMove(latest[0], latest[1])
  }
  const move = (ev: globalThis.PointerEvent) => {
    if (ev.pointerId !== e.pointerId) return
    const dx = ev.clientX - x0
    const dy = ev.clientY - y0
    if (!moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return
    moved = true
    latest = [dx, dy]
    if (!frame) frame = requestAnimationFrame(flush)
  }
  const finish = (cancelled: boolean) => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', cancel)
    window.removeEventListener('keydown', key)
    document.body.style.userSelect = ''
    if (frame) {
      cancelAnimationFrame(frame)
      onMove(latest[0], latest[1])
    }
    onEnd(moved, cancelled)
  }
  const up = (ev: globalThis.PointerEvent) => {
    if (ev.pointerId === e.pointerId) finish(false)
  }
  const cancel = (ev: globalThis.PointerEvent) => {
    if (ev.pointerId === e.pointerId) finish(true)
  }
  const key = (ev: globalThis.KeyboardEvent) => ev.key === 'Escape' && finish(true)
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', cancel)
  window.addEventListener('keydown', key)
  document.body.style.userSelect = 'none'
}

/** Eases an element from its dragged position to `to` (relative to where it is laid out), then hands over. */
function settle(el: HTMLElement, to: [number, number], done: () => void) {
  el.style.transition = `transform ${SETTLE_MS}ms cubic-bezier(0.2, 0, 0, 1), opacity ${SETTLE_MS}ms`
  el.style.transform = `translate3d(${to[0]}px, ${to[1]}px, 0)`
  el.style.opacity = ''
  window.setTimeout(done, SETTLE_MS + 20)
}

const resetStyles = (el: HTMLElement) => {
  el.style.transition = ''
  el.style.transform = ''
  el.style.opacity = ''
  el.style.willChange = ''
  el.style.cursor = ''
}

/** Handle props for the drag grip in a widget's header. */
export const canvasGrip = (id: WidgetId) => ({
  onPointerDown: (e: PointerEvent) => {
    const el = widgetEl(e.currentTarget as Element)
    const start = el && rectOf(el)
    if (!el || !start || e.button !== 0) return
    const autoHeight = isAutoHeight(id)
    const { size, zones } = useCanvas.getState()
    const { hard, soft } = obstacles(id)
    let pos = start
    const x0 = e.clientX
    const y0 = e.clientY
    let overScreen: string | undefined
    useCanvas.setState({ raised: id, active: { id, mode: 'move', rect: start }, overScreen: undefined })
    el.style.willChange = 'transform'
    track(
      e,
      (dx, dy) => {
        // Free movement, only kept on the canvas.
        pos = clampToCanvas({ ...start, x: start.x + dx, y: start.y + dy }, size)
        el.style.transform = `translate3d(${pos.x - start.x}px, ${pos.y - start.y}px, 0)`
        // Hint that this spot is not allowed: the widget will glide out of the focus area when dropped.
        const blocked = zones.some((z) => intersects(pos, inflate(z, ZONE_MARGIN)))
        el.style.opacity = blocked ? '0.6' : ''
        // Over a screen's drop target (shown while dragging when there is more than one screen)?
        const hit = document.elementFromPoint(x0 + dx, y0 + dy)?.closest<HTMLElement>('[data-screen-drop]')?.dataset.screenDrop
        if (hit !== overScreen) {
          overScreen = hit
          useCanvas.setState({ overScreen: hit })
        }
      },
      (moved, cancelled) => {
        const finish = () => {
          resetStyles(el)
          useCanvas.setState({ active: undefined, overScreen: undefined })
        }
        if (!moved) return finish()
        if (overScreen && !cancelled) {
          el.style.transition = 'transform 160ms ease-in, opacity 160ms'
          el.style.opacity = '0'
          el.style.transform += ' scale(0.8)'
          const target = overScreen
          return void window.setTimeout(() => {
            screenActions.sendWidget(id, target)
            finish()
          }, 170)
        }
        const target = cancelled ? start : (findClearSpot(pos, hard, soft, size) ?? start)
        settle(el, [target.x - start.x, target.y - start.y], () => {
          if (!cancelled) commit(id, target, autoHeight)
          // Let React lay the widget out at its new place before dropping the transform, so it does not flicker.
          requestAnimationFrame(() => requestAnimationFrame(finish))
        })
      },
    )
  },
  onKeyDown: (e: KeyboardEvent) => {
    const el = widgetEl(e.currentTarget as Element)
    // Alt+Shift+Arrow resizes; plain (or Shift) arrows move.
    if (e.altKey && e.shiftKey) return void (el && keyResize(id, el, e))
    const d = ARROWS[e.key]
    const start = el && rectOf(el)
    if (!d || !start) return
    e.preventDefault()
    const step = e.shiftKey ? KEY_STEP_BIG : KEY_STEP
    const { size } = useCanvas.getState()
    const { hard, soft } = obstacles(id)
    commit(id, resolveRect({ ...start, x: start.x + d[0] * step, y: start.y + d[1] * step }, hard, size, soft), isAutoHeight(id))
    useCanvas.setState({ raised: id })
  },
})

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/** Resizes by one keyboard step: Right/Down grow the right/bottom edge, Left/Up shrink it. */
const keyResize = (id: WidgetId, el: HTMLElement, e: KeyboardEvent) => {
  const d = ARROWS[e.key]
  const start = rectOf(el)
  if (!d || !start) return false
  e.preventDefault()
  const step = e.shiftKey && !e.altKey ? KEY_STEP_BIG : KEY_STEP
  const { size } = useCanvas.getState()
  const { hard } = obstacles(id)
  commit(id, resizeRectFrom('se', start, { dx: d[0] * step, dy: d[1] * step }, hard, size, minSizeOf(id)), false)
  useCanvas.setState({ raised: id })
  return true
}

/**
 * Handle props for one of the eight resize handles. The dragged edges follow the pointer and the opposite
 * edges stay put (so west/north also move the origin): a transform plus width/height written once per frame.
 * Double-click returns to automatic height. Only the bottom-right corner is focusable (arrow keys); every
 * widget can also be resized from the keyboard with Alt+Shift+Arrow on its move handle.
 */
export const canvasResizer = (id: WidgetId, handle: ResizeHandle) => ({
  onPointerDown: (e: PointerEvent) => {
    const el = widgetEl(e.currentTarget as Element)
    const start = el && rectOf(el)
    if (!el || !start || e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    const { size } = useCanvas.getState()
    // Only the clock area, top bar and dock stop a resize; growing over another widget is the user's call.
    const { hard } = obstacles(id)
    let live = start
    useCanvas.setState({ raised: id, active: { id, mode: 'resize', rect: start } })
    el.style.willChange = 'transform, width, height'
    document.body.style.cursor = getComputedStyle(e.currentTarget as Element).cursor
    track(
      e,
      (dx, dy) => {
        live = resizeRectFrom(handle, start, { dx, dy }, hard, size, minSizeOf(id))
        el.style.transform = `translate3d(${live.x - start.x}px, ${live.y - start.y}px, 0)`
        el.style.setProperty('--rz-w', `${live.w}px`)
        el.style.setProperty('--rz-h', `${live.h}px`)
      },
      (moved, cancelled) => {
        document.body.style.cursor = ''
        const finish = () => {
          el.style.transform = ''
          el.style.removeProperty('--rz-w')
          el.style.removeProperty('--rz-h')
          el.style.willChange = ''
          useCanvas.setState({ active: undefined })
        }
        // The live size lives in custom properties React does not own, so clearing them cannot undo its render.
        if (moved && !cancelled) commit(id, live, false)
        finish()
      },
    )
  },
  onDoubleClick: (e: React.MouseEvent) => {
    const el = widgetEl(e.currentTarget as Element)
    const start = el && rectOf(el)
    if (!el || !start) return
    // Keep the top edge where it is: measure the natural height, then store the position against that height.
    el.style.setProperty('--rz-h', 'auto')
    const natural = Math.min(el.offsetHeight, useCanvas.getState().size.h)
    el.style.removeProperty('--rz-h')
    commit(id, clampToCanvas({ ...start, h: natural }, useCanvas.getState().size), true)
  },
  onKeyDown: (e: KeyboardEvent) => {
    const el = widgetEl(e.currentTarget as Element)
    if (el) keyResize(id, el, e)
  },
})
