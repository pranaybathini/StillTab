import { useEffect, useRef, useState } from 'react'
import { cornerAt, createDwell, type Corner, type CornerAction, type HotCorners } from '@stilltab/core'

/**
 * Runs `onAction` when the pointer rests in a corner that has an action (a drive-by does nothing).
 * Returns the corner being waited on, for a hint. Listens on the window, so it never blocks clicks.
 */
export const useHotCorners = (corners: HotCorners, onAction: (a: CornerAction) => void, enabled: boolean): Corner | null => {
  const [armed, setArmed] = useState<Corner | null>(null)
  const latest = useRef({ corners, onAction })
  latest.current = { corners, onAction }
  const active = enabled && Object.values(corners).some((a) => a !== 'none')

  useEffect(() => {
    if (!active) return
    const dwell = createDwell(
      (c) => latest.current.onAction(latest.current.corners[c]),
      (c) => setArmed(c && latest.current.corners[c] !== 'none' ? c : null),
    )
    const onMove = (e: PointerEvent) => {
      const c = cornerAt(e.clientX, e.clientY, { w: window.innerWidth, h: window.innerHeight })
      dwell.set(c && latest.current.corners[c] !== 'none' ? c : null)
    }
    const onLeave = () => dwell.stop()
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      dwell.stop()
    }
  }, [active])

  return armed
}

const POSITION: Record<Corner, string> = {
  topLeft: 'top-0 left-0 rounded-br-full origin-top-left',
  topRight: 'top-0 right-0 rounded-bl-full origin-top-right',
  bottomLeft: 'bottom-0 left-0 rounded-tr-full origin-bottom-left',
  bottomRight: 'right-0 bottom-0 rounded-tl-full origin-bottom-right',
}

/** A soft quarter-circle that fills in while a corner is armed. */
export function CornerHint({ corner }: { corner: Corner | null }) {
  if (!corner) return null
  return (
    <div
      aria-hidden
      data-hot-corner={corner}
      className={`st-anim-fade pointer-events-none fixed z-50 size-14 bg-white/25 backdrop-blur-sm ${POSITION[corner]}`}
    />
  )
}
