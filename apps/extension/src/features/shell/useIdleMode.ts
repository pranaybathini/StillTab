import { useEffect, useState } from 'react'
import { createIdleTimer } from '@stilltab/core'

const EVENTS = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'] as const

/** True after `minutes` without input (0 or `enabled` false = never). Any input turns it off again. */
export const useIdleMode = (minutes: number, enabled: boolean): boolean => {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    if (!enabled || minutes <= 0) {
      setIdle(false)
      return
    }
    const timer = createIdleTimer(minutes * 60_000, setIdle)
    const poke = () => timer.poke()
    EVENTS.forEach((e) => window.addEventListener(e, poke, { passive: true }))
    return () => {
      timer.stop()
      EVENTS.forEach((e) => window.removeEventListener(e, poke))
    }
  }, [minutes, enabled])
  return idle
}
