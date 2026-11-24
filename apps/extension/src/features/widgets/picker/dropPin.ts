import { allPinned, clampToCanvas, DEFAULT_WIDGET_WIDTH, fromRect, resolveDrop, type WidgetId } from '@stilltab/core'
import { useWorkspace } from '@/state/store'
import { useCanvas } from '@/features/widgets/shell/canvasStore'

/**
 * A picker tile was dropped at a screen point: on the page it pins the widget there (turning it on first
 * if needed); on the dock it unpins it again; on the picker itself nothing happens. Returns true if it pinned.
 */
export function dropWidget(id: WidgetId, x: number, y: number): boolean {
  const at = document.elementFromPoint(x, y)
  if (!at || at.closest('[data-widget-picker]')) return false
  const ws = useWorkspace.getState()
  const isPinned = allPinned(ws.pinned).includes(id)
  if (at.closest('[data-dock]')) {
    if (isPinned) ws.togglePinned(id)
    return false
  }
  const { layer, size, zones, placed } = useCanvas.getState()
  if (!layer || size.w === 0) return false
  if (!isPinned) ws.togglePinned(id)
  const box = layer.getBoundingClientRect()
  const w = ws.placements[id]?.w ?? DEFAULT_WIDGET_WIDTH
  const others = Object.entries(placed).flatMap(([k, r]) => (k === id || !r ? [] : [r]))
  const rect = resolveDrop(clampToCanvas({ x: x - box.left - w / 2, y: y - box.top - 24, w, h: 160 }, size), zones, size, others)
  ws.setPlacement(id, fromRect(rect, size, true))
  return true
}
