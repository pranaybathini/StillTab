import { useMemo } from 'react'
import { screenList } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { useCanvas } from '@/features/widgets/shell/canvasStore'

/**
 * While a widget is being dragged and there is more than one screen, the other screens appear along the top as
 * drop targets: let go over one and the widget moves there. (Found with `data-screen-drop`; the drag code reads it.)
 */
export function ScreenDropTargets() {
  const dragging = useCanvas((s) => s.active?.mode === 'move')
  const over = useCanvas((s) => s.overScreen)
  const parked = useWorkspace((s) => s.screens)
  const order = useWorkspace((s) => s.screenOrder)
  const activeScreenId = useWorkspace((s) => s.activeScreenId)
  const screenName = useWorkspace((s) => s.screenName)
  const others = useMemo(
    () => screenList({ screens: parked, screenOrder: order, activeScreenId, screenName }).filter((s) => !s.active),
    [parked, order, activeScreenId, screenName],
  )
  if (!dragging || !others.length) return null
  return (
    <div
      role="group"
      aria-label="Move to another screen"
      className="st-anim-fade pointer-events-none fixed inset-x-0 top-[calc(var(--st-edge)+3.5rem)] z-40 flex flex-wrap justify-center gap-3 px-6"
    >
      {others.map((s) => (
        <div
          key={s.id}
          data-screen-drop={s.id}
          className={cn(
            'pointer-events-auto grid h-16 min-w-36 place-items-center rounded-surface border border-dashed px-5 text-sm text-canvas backdrop-blur-xl transition-[background-color,transform,border-color] duration-200',
            over === s.id ? 'scale-105 border-accent bg-accent/30' : 'border-canvas-line bg-canvas-chip',
          )}
        >
          <span className="grid justify-items-center">
            <span className="text-[11px] tracking-wide text-canvas-subtle uppercase">Move to</span>
            <span className="font-medium">{s.name}</span>
          </span>
        </div>
      ))}
    </div>
  )
}
