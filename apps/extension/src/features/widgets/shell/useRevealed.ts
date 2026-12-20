import { useEffect, useState, type RefObject } from 'react'
import { dockRevealed, type DockPosition } from '@stilltab/core'

/** Auto-hide: shown while the pointer is near the dock's edge or focus is inside; the dock stays in the tab order. */
export function useRevealed(autoHide: boolean, position: DockPosition, holdOpen: boolean, ref: RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false)
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    if (!autoHide) return
    const onMove = (e: PointerEvent) => {
      if (e.buttons) return
      setNear((was) => dockRevealed(e.clientY, window.innerHeight, position, was))
    }
    const onLeave = () => setNear(false)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [autoHide, position])
  useEffect(() => {
    const el = ref.current
    if (!autoHide || !el) return
    const on = () => setFocused(true)
    const off = (e: FocusEvent) => setFocused(!!e.relatedTarget && el.contains(e.relatedTarget as Node))
    el.addEventListener('focusin', on)
    el.addEventListener('focusout', off)
    return () => {
      el.removeEventListener('focusin', on)
      el.removeEventListener('focusout', off)
    }
  }, [autoHide, ref])
  return !autoHide || near || focused || holdOpen
}
