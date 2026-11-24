/**
 * Idle mode: after a while without input the page turns calm (quiet or screensaver).
 * Pure pieces: the timer, the setting, and the slow drift that keeps a screensaver clock from burning in.
 */

export const IDLE_MODES = ['quiet', 'screensaver'] as const
export type IdleMode = (typeof IDLE_MODES)[number]
export type IdleSettings = { minutes: number; mode: IdleMode }

export const defaultIdle = (): IdleSettings => ({ minutes: 0, mode: 'quiet' })
export const MAX_IDLE_MINUTES = 240

/** Whole minutes in 0..MAX; 0 means off. */
export const clampIdleMinutes = (m: number): number => (Number.isFinite(m) ? Math.min(Math.max(Math.round(m), 0), MAX_IDLE_MINUTES) : 0)

/**
 * Calls `onChange(true)` after `ms` without `poke()`, and `onChange(false)` on the first poke after that.
 * `poke` is cheap to call on every input event.
 */
export const createIdleTimer = (ms: number, onChange: (idle: boolean) => void) => {
  let idle = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const arm = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      idle = true
      onChange(true)
    }, ms)
  }
  arm()
  return {
    poke: () => {
      if (idle) {
        idle = false
        onChange(false)
      }
      arm()
    },
    stop: () => clearTimeout(timer),
  }
}

/**
 * Where a drifting element sits at `elapsedMs`: fractions (0..1) of the free space, moving in a slow loop
 * that never repeats exactly (two unrelated periods), so no pixel stays lit for long.
 */
export const driftPosition = (elapsedMs: number, periodMs = 240_000): { fx: number; fy: number } => ({
  fx: 0.5 + 0.5 * Math.sin((2 * Math.PI * elapsedMs) / periodMs),
  fy: 0.5 + 0.5 * Math.sin((2 * Math.PI * elapsedMs) / (periodMs * 0.73)),
})
