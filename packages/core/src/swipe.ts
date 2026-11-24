/**
 * Swipe decisions for switching screens. Pure: the UI feeds raw wheel and
 * touch measurements in and gets back "go to the next/previous screen" or nothing.
 *
 * Direction: +1 = next screen (content moves left: wheel deltaX > 0, finger moves left).
 */

export type SwipeDir = -1 | 0 | 1

export const SWIPE_AXES = ['horizontal', 'vertical', 'off'] as const
export const SWIPE_SENSITIVITIES = ['low', 'normal', 'high'] as const
export const WHEEL_MODIFIERS = ['none', 'alt', 'shift'] as const

/** How the user switches screens. The defaults are the original, hard-coded behaviour. */
export type ScreenNav = {
  swipe: (typeof SWIPE_AXES)[number]
  sensitivity: (typeof SWIPE_SENSITIVITIES)[number]
  /** Flip the direction of swipes and modifier+wheel. */
  invert: boolean
  /** Hold this key and turn a plain mouse wheel to switch. */
  wheelModifier: (typeof WHEEL_MODIFIERS)[number]
  /** Swiping across the screen-switching axis changes profile (up and down when screens go sideways). */
  profiles: boolean
}

export const defaultScreenNav = (): ScreenNav => ({
  swipe: 'horizontal',
  sensitivity: 'normal',
  invert: false,
  wheelModifier: 'none',
  profiles: true,
})

/** The gestures the app uses (not configurable): two-finger swipe sideways for screens, up and down for profiles; quick to trigger. */
export const APP_NAV: ScreenNav = { swipe: 'horizontal', sensitivity: 'high', invert: false, wheelModifier: 'none', profiles: true }

/** Sensitivity sets how far a swipe must travel and how long to wait before the next. */
const TUNING = {
  low: { threshold: 140, cooldownMs: 600 },
  normal: { threshold: 80, cooldownMs: 450 },
  high: { threshold: 45, cooldownMs: 300 },
} as const

/** One mouse-wheel notch is about 100 px, so with a modifier held it must always be enough. */
const NOTCH = 100

export const SWIPE = {
  /** Horizontal wheel distance (px) that counts as a swipe. */
  threshold: 80,
  /** Minimum quiet time (ms) after a switch before another can start. */
  cooldownMs: 450,
  /** A pause (ms) in wheel events that means the fingers lifted and the inertia ended. */
  gapMs: 110,
  /** Horizontal must beat vertical by this factor, or it is a scroll. */
  dominance: 1.4,
  /** Touch: distance (px) that always counts, or a smaller one if fast enough. */
  touchDistance: 64,
  touchMinDistance: 28,
  touchVelocity: 0.5, // px per ms
} as const

export type WheelState = {
  /** Horizontal distance gathered by the current gesture. */
  acc: number
  /** Time of the previous wheel event. */
  last: number
  /** Until this time every event is ignored (after a switch). */
  lockUntil: number
  /** After a switch: true until the gesture (and its inertia tail) is over. */
  spent: boolean
  /** |deltaX| of the previous event, to tell a decaying tail from a new swipe. */
  mag: number
}

export const initialWheel = (): WheelState => ({ acc: 0, last: -Infinity, lockUntil: -Infinity, spent: false, mag: 0 })

export type WheelInput = {
  dx: number
  dy: number
  now: number
  /** Pointer is over an input, or an area that scrolls along the swipe axis. */
  blocked?: boolean
  /** Modifier keys held during the event (for `wheelModifier`). */
  alt?: boolean
  shift?: boolean
}

const dirOf = (n: number, nav: ScreenNav): SwipeDir => ((n > 0 ? 1 : -1) * (nav.invert ? -1 : 1)) as SwipeDir

/**
 * One wheel event in, `[next state, direction]` out. A trackpad swipe sends
 * a stream of events that keeps going as inertia after the fingers lift, so
 * after firing we stay `spent` until the stream pauses, or a clearly stronger
 * event starts a new swipe once the cooldown has passed.
 */
export const swipeWheel = (
  state: WheelState,
  { dx, dy, now, blocked, alt, shift }: WheelInput,
  nav: ScreenNav = defaultScreenNav(),
): [WheelState, SwipeDir] => {
  // With the modifier held a plain wheel is the axis (Chrome turns shift+wheel into deltaX, so take the larger).
  const held = (nav.wheelModifier === 'alt' && alt) || (nav.wheelModifier === 'shift' && shift)
  const mode = held ? 'wheel' : nav.swipe
  // `d` moves along the axis (positive = next), `cross` is the other way.
  const d = mode === 'vertical' ? dy : mode === 'wheel' ? (Math.abs(dy) >= Math.abs(dx) ? dy : dx) : dx
  const cross = mode === 'vertical' ? dx : mode === 'wheel' ? 0 : dy
  const tune = TUNING[nav.sensitivity]
  const threshold = held ? Math.min(tune.threshold, NOTCH) : tune.threshold
  const ax = Math.abs(d)
  const gap = now - state.last
  const fresh = gap > SWIPE.gapMs
  const base: WheelState = fresh ? { ...state, acc: 0, spent: false, mag: 0 } : state

  // Mostly vertical or blocked: not ours. Forget any partial swipe.
  if (blocked || mode === 'off' || ax === 0 || ax < Math.abs(cross) * SWIPE.dominance) return [{ ...base, acc: 0, last: now, mag: 0 }, 0]

  const next = { ...base, last: now, mag: ax }
  if (now < state.lockUntil) return [next, 0]
  if (base.spent) {
    // Still the tail of the previous swipe unless the wheel speeds up clearly.
    if (ax > base.mag * 1.8 && ax >= 20) return [{ ...next, spent: false, acc: d }, 0]
    return [next, 0]
  }
  // A change of direction starts over.
  const acc = Math.sign(base.acc) === Math.sign(d) ? base.acc + d : d
  if (Math.abs(acc) >= threshold) {
    return [{ ...next, acc: 0, spent: true, lockUntil: now + tune.cooldownMs }, dirOf(acc, nav)]
  }
  return [{ ...next, acc }, 0]
}

/** A finished touch drag along the swipe axis: far enough or quick enough. Finger left/up = next. */
export const swipeTouch = ({ dx, dy, ms }: { dx: number; dy: number; ms: number }, nav: ScreenNav = defaultScreenNav()): SwipeDir => {
  if (nav.swipe === 'off') return 0
  const [along, cross] = nav.swipe === 'vertical' ? [dy, dx] : [dx, dy]
  const scale = TUNING[nav.sensitivity].threshold / TUNING.normal.threshold
  const ad = Math.abs(along)
  if (ad < SWIPE.touchMinDistance * scale || ad < Math.abs(cross) * SWIPE.dominance) return 0
  const fast = ad / Math.max(ms, 1) >= SWIPE.touchVelocity
  return ad >= SWIPE.touchDistance * scale || fast ? dirOf(-along, nav) : 0
}

/** The nav used for profile swipes: the other axis, no modifier wheel. `off` when the user turned profile swipes off. */
export const profileNav = (nav: ScreenNav): ScreenNav => ({
  ...nav,
  swipe: !nav.profiles ? 'off' : nav.swipe === 'vertical' ? 'horizontal' : 'vertical',
  wheelModifier: 'none',
})
