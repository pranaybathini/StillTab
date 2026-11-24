import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { RotateCcw } from 'lucide-react'
import {
  allPinned,
  autoPlace,
  DEFAULT_WIDGET_WIDTH,
  inflate,
  intersects,
  resolveRect,
  toRect,
  ZONE_MARGIN,
  type Rect,
  type ResizeHandle,
  type WidgetId,
} from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { contentBounds } from './contentBounds'
import { canvasGrip, canvasResizer } from './canvasInteraction'
import { useCanvas } from './canvasStore'
import { WidgetFrame } from './WidgetFrame'

/** Ids of the widgets drawn on the canvas: everything pinned to the page. */
export const useCanvasIds = (): WidgetId[] => {
  const pinned = useWorkspace((s) => s.pinned)
  const enabled = useWorkspace((s) => s.enabled)
  return allPinned(pinned).filter((id) => enabled.includes(id))
}

const relativeTo = (el: HTMLElement, layer: Element): Rect => {
  const o = layer.getBoundingClientRect()
  // The focus area is a full-width column around a narrower clock and search: use what is really drawn.
  const r = el.hasAttribute('data-zone-content') ? contentBounds(el) : el.getBoundingClientRect()
  const box = 'left' in r ? { x: r.left, y: r.top, w: r.width, h: r.height } : r
  return { x: box.x - o.left, y: box.y - o.top, w: box.w, h: box.h }
}

/**
 * The layer widgets can be placed in: the whole page, except over the hard
 * zones (`zoneRefs`: the focus area, top bar and dock). It fills its parent and
 * lets clicks through everywhere except on the widgets themselves.
 */
export function Canvas({ zoneRefs, className }: { zoneRefs: RefObject<HTMLElement | null>[]; className?: string }) {
  const layerRef = useRef<HTMLDivElement>(null)
  const ids = useCanvasIds()
  const idsKey = ids.join()
  const measureRef = useRef<() => void>(() => {})

  // Keep the store's canvas size and focus zone current.
  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    const measure = () => {
      useCanvas.setState({
        layer,
        size: { w: layer.clientWidth, h: layer.clientHeight },
        zones: zoneRefs.flatMap((r) => (r.current ? [relativeTo(r.current, layer)] : [])),
      })
    }
    measureRef.current = measure
    measure()
    window.addEventListener('resize', measure)
    const ro = new ResizeObserver(measure)
    ro.observe(layer)
    // The focus area also moves without resizing (anchored layout, wrapped shortcuts): watch its parent too.
    zoneRefs.forEach((r) => {
      if (!r.current) return
      ro.observe(r.current)
      if (r.current.parentElement) ro.observe(r.current.parentElement)
    })
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
      useCanvas.setState({ layer: null, zones: [], unplaced: [] })
    }
  }, [zoneRefs, idsKey])

  // Re-measure when anything that changes the focus area's position or content is toggled.
  const focusLayout = useWorkspace((s) => `${s.layout}|${s.showSearch}|${s.showShortcuts}|${s.shortcuts.length}|${s.clockFont}`)
  useEffect(() => {
    const t = requestAnimationFrame(() => measureRef.current())
    return () => cancelAnimationFrame(t)
  }, [focusLayout])

  const placements = useWorkspace((s) => s.placements)
  const size = useCanvas((s) => s.size)
  const zones = useCanvas((s) => s.zones)
  const active = useCanvas((s) => s.active)
  // The dock and top bar can move without resizing (chips appear, the dock re-centres): re-measure when a drag begins.
  const dragging = active?.id
  useEffect(() => {
    if (dragging) measureRef.current()
  }, [dragging])
  const [heights, setHeights] = useState<Partial<Record<WidgetId, number>>>({})

  // Lay widgets out in order: saved placements first keep their place, new ones take the first free spot.
  // Each keeps clear of the focus area, and of the widgets before it when there is room.
  const { layout, unplaced } = useMemo(() => {
    const out: Partial<Record<WidgetId, Rect>> = {}
    const none: WidgetId[] = []
    const taken: Rect[] = []
    if (size.w > 0) {
      for (const id of ids) {
        const p = placements[id]
        const h = heights[id] ?? 240
        const rect = p
          ? resolveRect(toRect(p, size, h), zones, size, taken)
          : autoPlace({ w: Math.min(DEFAULT_WIDGET_WIDTH, size.w), h: Math.min(h, size.h) }, zones, taken, size)
        // No room clear of the clock, top bar and dock (a small window): leave it to the dock.
        if (zones.some((z) => intersects(rect, z))) {
          none.push(id)
          continue
        }
        out[id] = rect
        taken.push(rect)
      }
    }
    return { layout: out, unplaced: none }
  }, [ids, placements, size, zones, heights])

  // Publish it, so a widget being dragged can avoid the others and the dock can take over the rest.
  useEffect(() => useCanvas.setState({ placed: layout, unplaced }), [layout, unplaced])

  return (
    <div ref={layerRef} aria-label="Widget canvas" className={cn('pointer-events-none absolute inset-3 z-20', className)}>
      {active?.mode === 'move' &&
        zones.map((z, i) => (
          <div
            key={i}
            aria-hidden
            className="st-anim-fade absolute rounded-surface border border-dashed border-canvas-line"
            style={{
              left: inflate(z, ZONE_MARGIN).x,
              top: inflate(z, ZONE_MARGIN).y,
              width: inflate(z, ZONE_MARGIN).w,
              height: inflate(z, ZONE_MARGIN).h,
            }}
          />
        ))}
      {ids.map((id) =>
        layout[id] ? (
          <PlacedWidget key={id} id={id} rect={layout[id]} onHeight={(h) => setHeights((m) => (m[id] === h ? m : { ...m, [id]: h }))} />
        ) : null,
      )}
    </div>
  )
}

function PlacedWidget({ id, rect, onHeight }: { id: WidgetId; rect: Rect; onHeight: (h: number) => void }) {
  const placement = useWorkspace((s) => s.placements[id])
  const clearPlacement = useWorkspace((s) => s.clearPlacement)
  const active = useCanvas((s) => (s.active?.id === id ? s.active : undefined))
  const raised = useCanvas((s) => s.raised === id)
  const canvasHeight = useCanvas((s) => s.size.h)
  const ref = useRef<HTMLDivElement>(null)

  // A widget without a fixed height sizes to its content; report that so it can be kept on the canvas.
  useEffect(() => {
    const el = ref.current
    if (!el || placement?.h !== undefined) return
    const ro = new ResizeObserver(() => onHeight(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [placement?.h, onHeight])

  const fixedHeight = placement?.h !== undefined ? rect.h : undefined
  return (
    <div
      ref={ref}
      data-widget={id}
      className="group/widget st-anim-fade pointer-events-auto absolute"
      style={{
        left: rect.x,
        top: rect.y,
        // While resizing, `--rz-w/--rz-h` (set by canvasInteraction) override the laid-out size.
        width: `var(--rz-w, ${rect.w}px)`,
        height: `var(--rz-h, ${fixedHeight === undefined ? 'auto' : `${fixedHeight}px`})`,
        zIndex: raised ? 2 : 1,
        // A widget taller than the whole canvas scrolls; otherwise it is moved up to fit, never squashed.
        ['--widget-max-h' as string]: `${canvasHeight}px`,
      }}
    >
      <WidgetFrame
        id={id}
        variant="canvas"
        className={cn(
          'st-scroll h-full max-h-[var(--widget-max-h)] content-start overflow-y-auto shadow-soft',
          active && 'ring-1 ring-accent/50',
        )}
        grip={canvasGrip(id)}
        action={placement ? { label: 'Reset position', icon: <RotateCcw size={14} />, run: () => clearPlacement(id) } : undefined}
      />
      <ResizeHandles id={id} />
    </div>
  )
}

/** Hit areas: thin strips along the edges (wider on touch screens) and square corners above them. */
const HANDLE_CLASS: Record<ResizeHandle, string> = {
  n: 'inset-x-3 -top-1.5 h-2.5 cursor-ns-resize pointer-coarse:h-4',
  s: 'inset-x-3 -bottom-1.5 h-2.5 cursor-ns-resize pointer-coarse:h-4',
  w: 'inset-y-3 -left-1.5 w-2.5 cursor-ew-resize pointer-coarse:w-4',
  e: 'inset-y-3 -right-1.5 w-2.5 cursor-ew-resize pointer-coarse:w-4',
  nw: '-top-1.5 -left-1.5 size-4 cursor-nwse-resize pointer-coarse:size-6',
  ne: '-top-1.5 -right-1.5 size-4 cursor-nesw-resize pointer-coarse:size-6',
  sw: '-bottom-1.5 -left-1.5 size-4 cursor-nesw-resize pointer-coarse:size-6',
  se: '-right-1.5 -bottom-1.5 size-4 cursor-nwse-resize pointer-coarse:size-6',
}
/** The corner grip is drawn as an arc hugging its corner. */
const GRIP_PATH: Partial<Record<ResizeHandle, string>> = {
  se: 'M9 3v4a2 2 0 0 1-2 2H3',
  sw: 'M1 3v4a2 2 0 0 0 2 2h4',
  ne: 'M9 7V3a2 2 0 0 0-2-2H3',
  nw: 'M1 7V3a2 2 0 0 1 2-2h4',
}

const HANDLES: ResizeHandle[] = ['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se']

/** Invisible edge handles plus corner grips that appear on hover or focus. The bottom-right one is focusable. */
function ResizeHandles({ id }: { id: WidgetId }) {
  return (
    <>
      {HANDLES.map((handle) => {
        const corner = handle.length === 2
        const props = canvasResizer(id, handle)
        const common = cn('absolute touch-none', corner ? 'z-[2] grid place-items-center text-fg-subtle' : 'z-[1]', HANDLE_CLASS[handle])
        const grip = (
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            aria-hidden
            className="opacity-0 transition-opacity group-hover/widget:opacity-70 group-focus-within/widget:opacity-70 motion-reduce:transition-none pointer-coarse:opacity-60"
          >
            <path d={GRIP_PATH[handle]} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          </svg>
        )
        if (handle === 'se') {
          return (
            <button
              key={handle}
              type="button"
              data-resize={handle}
              aria-label="Resize widget. Drag any edge or corner, or use the arrow keys here. Double-click for automatic height."
              title="Drag to resize"
              {...props}
              className={cn(common, 'rounded-md focus-visible:[&>svg]:opacity-100')}
            >
              {grip}
            </button>
          )
        }
        return (
          <div key={handle} data-resize={handle} aria-hidden {...props} className={common}>
            {corner && grip}
          </div>
        )
      })}
    </>
  )
}
