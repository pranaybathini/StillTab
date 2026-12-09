import { useEffect } from 'react'

/** Gentle by default: this is a backdrop, not a soundtrack. */
const VOLUME = 0.5

/**
 * Runs `start` now and, if the browser refuses (it blocks sound before the person has touched the page),
 * once more on their first click, tap or key press. Returns a cleanup that also removes the pending listeners.
 */
export const startWhenAllowed = (start: () => Promise<void> | void): (() => void) => {
  const events = ['pointerdown', 'keydown'] as const
  const retry = () => {
    events.forEach((e) => window.removeEventListener(e, retry))
    void Promise.resolve(start()).catch(() => undefined)
  }
  const stop = () => events.forEach((e) => window.removeEventListener(e, retry))
  Promise.resolve(start()).catch(() => events.forEach((e) => window.addEventListener(e, retry, { once: true })))
  return stop
}

/** Plays a seamless audio loop while `on`; pauses while the tab is out of sight. Nothing is created while off. */
export function useAudioLoop(url: string | null, on: boolean) {
  useEffect(() => {
    if (!url || !on) return
    const audio = new Audio(url)
    audio.loop = true
    audio.volume = VOLUME
    const stopWaiting = startWhenAllowed(() => audio.play())
    const sync = () => (document.hidden ? audio.pause() : void audio.play().catch(() => undefined))
    document.addEventListener('visibilitychange', sync)
    return () => {
      stopWaiting()
      document.removeEventListener('visibilitychange', sync)
      audio.pause()
      audio.removeAttribute('src')
    }
  }, [url, on])
}

/** The sound of the user's own video: unmutes the element while `on`, muted again when off. */
export function useVideoSound(el: HTMLVideoElement | null, on: boolean) {
  useEffect(() => {
    if (!el) return
    if (!on) {
      el.muted = true
      return
    }
    el.volume = VOLUME
    // Unmuting a video that is already playing can be refused before the first touch: stay muted, retry on it.
    el.muted = false
    return startWhenAllowed(async () => {
      el.muted = false
      await el.play()
    })
  }, [el, on])
}
