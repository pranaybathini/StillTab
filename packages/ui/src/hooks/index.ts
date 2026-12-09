import { useEffect, useState, type RefObject } from 'react'

const useMedia = (query: string, fallback: boolean) => {
  const [match, setMatch] = useState(() => window.matchMedia?.(query).matches ?? fallback)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

export const useMediaQuery = (query: string) => useMedia(query, false)
export const usePrefersDark = () => useMedia('(prefers-color-scheme: dark)', true)
export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)', false)

/** Re-renders on an interval aligned to wall-clock boundaries. */
export const useNow = (stepMs = 1000) => {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let t: number
    const schedule = () => {
      t = window.setTimeout(
        () => {
          setNow(new Date())
          schedule()
        },
        stepMs - (Date.now() % stepMs),
      )
    }
    schedule()
    return () => window.clearTimeout(t)
  }, [stepMs])
  return now
}

/** Closes something when clicking outside `ref` or pressing Escape. Floating layers (`data-st-layer`) are ignored. */
export const useDismiss = (ref: RefObject<HTMLElement | null>, onDismiss: () => void, active = true) => {
  useEffect(() => {
    if (!active) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element
      // Clicks inside floating layers (dropdowns, dialogs) belong to whoever opened them.
      if (t.closest?.('[data-st-layer]')) return
      if (ref.current && !ref.current.contains(t)) onDismiss()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target as Element).closest?.('[data-st-layer]')) onDismiss()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [ref, onDismiss, active])
}

/** True after `ms` without pointer or keyboard activity. */
/** True after `ms` without input. `startIdle`: already idle when enabled, until the first input. */
export const useIdle = (ms: number, enabled: boolean, startIdle = false) => {
  const [idle, setIdle] = useState(enabled && startIdle)
  useEffect(() => {
    if (!enabled) {
      setIdle(false)
      return
    }
    if (startIdle) setIdle(true)
    let t = window.setTimeout(() => setIdle(true), ms)
    const wake = () => {
      setIdle(false)
      window.clearTimeout(t)
      t = window.setTimeout(() => setIdle(true), ms)
    }
    // Autofocus on load fires focusin with no one at the keyboard: a page that starts idle ignores it (Tab sends keydown first).
    const events = startIdle
      ? (['pointermove', 'pointerdown', 'keydown', 'wheel'] as const)
      : (['pointermove', 'pointerdown', 'keydown', 'wheel', 'focusin'] as const)
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }))
    return () => {
      window.clearTimeout(t)
      events.forEach((e) => window.removeEventListener(e, wake))
    }
  }, [ms, enabled, startIdle])
  return idle
}
