/**
 * Hot corners: an action fires when the pointer rests in a screen corner.
 * Pure helpers only; the page wires pointer events and the actions.
 */

export const CORNERS = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as const
export type Corner = (typeof CORNERS)[number]

export const CORNER_ACTIONS = ['none', 'studio', 'focus-start', 'toggle-quiet', 'screensaver', 'search'] as const
export type CornerAction = (typeof CORNER_ACTIONS)[number]

export type HotCorners = Record<Corner, CornerAction>

export const defaultHotCorners = (): HotCorners => ({ topLeft: 'none', topRight: 'none', bottomLeft: 'none', bottomRight: 'none' })

/** Size (px) of the square that counts as a corner. */
export const CORNER_SIZE = 24
/** How long the pointer must rest in a corner before the action fires, so a drive-by does nothing. */
export const CORNER_DWELL_MS = 300

/** The corner a point is in, or null. `view` is the viewport size. */
export const cornerAt = (x: number, y: number, view: { w: number; h: number }, size = CORNER_SIZE): Corner | null => {
  const left = x >= 0 && x < size
  const right = x <= view.w && x > view.w - size
  const top = y >= 0 && y < size
  const bottom = y <= view.h && y > view.h - size
  if (top && left) return 'topLeft'
  if (top && right) return 'topRight'
  if (bottom && left) return 'bottomLeft'
  if (bottom && right) return 'bottomRight'
  return null
}

type Timers = { set: (fn: () => void, ms: number) => unknown; clear: (id: unknown) => void }
const realTimers: Timers = { set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id as ReturnType<typeof setTimeout>) }

/**
 * Fires `onFire(corner)` once the pointer has stayed in the same corner for `ms`; it will not fire again
 * until the pointer has left and re-entered. `onArm` reports the corner being waited on (null = none), for feedback.
 */
export const createDwell = (
  onFire: (corner: Corner) => void,
  onArm: (corner: Corner | null) => void = () => {},
  ms = CORNER_DWELL_MS,
  timers: Timers = realTimers,
) => {
  let current: Corner | null = null
  let timer: unknown
  const set = (corner: Corner | null) => {
    if (corner === current) return
    timers.clear(timer)
    current = corner
    onArm(corner)
    if (corner)
      timer = timers.set(() => {
        onFire(corner)
        onArm(null) // fired: the affordance goes away; `current` stays so it does not repeat
      }, ms)
  }
  return { set, stop: () => set(null) }
}
