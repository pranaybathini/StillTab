import { allPinned, clampToCanvas, DEFAULT_WIDGET_WIDTH, fromRect, findClearSpot, SIZE_LIMITS, type WidgetId } from '@stilltab/core'
import { useWorkspace } from '@/state/store'
import { minSizeOf } from '@/features/widgets/registry'
import { useToast } from '@/shared/toast/toastStore'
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
  const box = layer.getBoundingClientRect()
  const min = minSizeOf(id)
  const saved = ws.placements[id]
  const w = Math.max(min?.w ?? 0, placed[id]?.w ?? saved?.w ?? DEFAULT_WIDGET_WIDTH)
  const h = Math.max(min?.h ?? 0, placed[id]?.h ?? saved?.h ?? 240)
  const others = Object.entries(placed).flatMap(([k, r]) => (k === id || !r ? [] : [r]))
  const wanted = clampToCanvas({ x: x - box.left - w / 2, y: y - box.top - 24, w, h }, size)
  const rect =
    findClearSpot(wanted, zones, others, size) ??
    findClearSpot({ ...wanted, w: min?.w ?? SIZE_LIMITS.minW, h: min?.h ?? SIZE_LIMITS.minH }, zones, others, size)
  if (!rect || rect.w < (min?.w ?? SIZE_LIMITS.minW)) {
    useToast.getState().show({ message: 'No room here. Move or resize a widget, or try another screen.' })
    return false
  }
  if (!isPinned) ws.enablePin(id)
  ws.setPlacement(id, fromRect(rect, size, saved?.h === undefined && rect.h === h))
  useCanvas.setState({ raised: id })
  return true
}
