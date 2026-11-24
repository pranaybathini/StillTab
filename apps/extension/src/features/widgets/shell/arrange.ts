import { arrangeRects, fromRect, type Placements } from '@stilltab/core'
import { useToast } from '@/shared/toast/toastStore'
import { useWorkspace } from '@/state/store'
import { useCanvas } from './canvasStore'

/** How many widgets of the active screen are on the canvas right now. */
export const arrangeable = () => Object.keys(useCanvas.getState().placed).length

/** Tidy the widgets on this screen; the toast offers an undo that restores every position. */
export function arrangeWidgets(): boolean {
  const { placed, zones, size } = useCanvas.getState()
  const ws = useWorkspace.getState()
  const items = Object.entries(placed).flatMap(([id, rect]) => (rect ? [{ id, rect }] : []))
  if (items.length < 2 || size.w === 0) return false
  const before: Placements = ws.placements
  const next = arrangeRects(items, zones, size)
  const placements: Placements = { ...before }
  for (const [id, rect] of Object.entries(next)) placements[id] = fromRect(rect, size, before[id]?.h === undefined)
  useWorkspace.setState({ placements })
  useToast.getState().show({
    message: 'Widgets arranged',
    action: { label: 'Undo', run: () => useWorkspace.setState({ placements: before }) },
  })
  return true
}
