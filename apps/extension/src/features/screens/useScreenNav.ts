import { useEffect } from 'react'
import { APP_NAV, initialWheel, profileNav, swipeTouch, swipeWheel, type ScreenNav, type SwipeDir, type WheelState } from '@stilltab/core'
import { useWorkspace } from '@/state/store'
import { useProfiles } from '@/shared/platform/profilesStorage'
import { loadProfiles } from '@/shared/platform/profilesStorage'
import { stepProfile } from '@/features/profiles/profileStep'
import { screenActions } from './screenActions'

const TEXT_FIELD = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]'

/** The element can scroll along the swipe axis, so a swipe over it belongs to it. */
const scrolls = (el: Element, axis: 'x' | 'y') => {
  const s = getComputedStyle(el)
  const [overflow, scroll, client] =
    axis === 'x' ? [s.overflowX, el.scrollWidth, el.clientWidth] : [s.overflowY, el.scrollHeight, el.clientHeight]
  return (overflow === 'auto' || overflow === 'scroll') && scroll > client
}

/**
 * A swipe that starts here is not ours: a text field, an open dialog, or
 * something that scrolls along `axis`. With no axis (a deliberate
 * modifier+wheel) only fields and dialogs block.
 */
export const swipeBlockedAt = (target: EventTarget | null, axis: 'x' | 'y' | null = 'x'): boolean => {
  if (!(target instanceof Element)) return false
  if (target.closest(`${TEXT_FIELD}, [role="dialog"], [data-no-swipe]`)) return true
  if (!axis) return false
  for (let el: Element | null = target; el && el !== document.documentElement; el = el.parentElement) if (scrolls(el, axis)) return true
  return false
}

/** What the gestures ask for; the page steps screens, the settings pad only shows what was detected. */
export type NavSink = { step: (dir: -1 | 1) => void; stepProfile?: (dir: -1 | 1) => void }

/**
 * Listens for the configured gestures on `target` (wheel, touch). `guarded` applies the page rules (not over fields, dialogs
 * or scrollable areas); the settings pad turns them off. Returns the cleanup.
 */
export function attachScreenNav(target: HTMLElement | Window, nav: ScreenNav, sink: NavSink, guarded = true): () => void {
  const el = target as HTMLElement
  const axis = nav.swipe === 'vertical' ? 'y' : 'x'
  let wheel: WheelState = initialWheel()
  const go = (dir: SwipeDir) => dir && sink.step(dir)
  // The other axis changes profile. Only plain swipes: the modifier wheel stays with screens.
  const pNav = profileNav(nav)
  const pAxis = pNav.swipe === 'vertical' ? 'y' : 'x'
  let pWheel: WheelState = initialWheel()
  const goProfile = (dir: SwipeDir) => dir && sink.stepProfile?.(dir)

  const onWheel = (e: WheelEvent) => {
    // Pinch-zoom arrives as ctrl+wheel; line/page units come from mouse wheels and are not swipes.
    if (e.ctrlKey || e.deltaMode !== 0) return
    const modifier = (nav.wheelModifier === 'alt' && e.altKey) || (nav.wheelModifier === 'shift' && e.shiftKey)
    const blocked = guarded && swipeBlockedAt(e.target, modifier ? null : axis)
    const [next, dir] = swipeWheel(wheel, { dx: e.deltaX, dy: e.deltaY, now: e.timeStamp, blocked, alt: e.altKey, shift: e.shiftKey }, nav)
    wheel = next
    go(dir)
    if (sink.stepProfile && pNav.swipe !== 'off' && !modifier) {
      const pBlocked = guarded && swipeBlockedAt(e.target, pAxis)
      const [pn, pdir] = swipeWheel(pWheel, { dx: e.deltaX, dy: e.deltaY, now: e.timeStamp, blocked: pBlocked }, pNav)
      pWheel = pn
      goProfile(pdir)
    }
  }

  let touch: { x: number; y: number; t: number } | null = null
  const onTouchStart = (e: TouchEvent) => {
    const p = e.touches[0]
    touch = e.touches.length === 1 && !(guarded && swipeBlockedAt(e.target, axis)) ? { x: p.clientX, y: p.clientY, t: e.timeStamp } : null
  }
  const onTouchEnd = (e: TouchEvent) => {
    const p = e.changedTouches[0]
    if (touch) {
      const m = { dx: p.clientX - touch.x, dy: p.clientY - touch.y, ms: e.timeStamp - touch.t }
      go(swipeTouch(m, nav))
      if (sink.stepProfile) goProfile(swipeTouch(m, pNav))
    }
    touch = null
  }

  el.addEventListener('wheel', onWheel as EventListener, { passive: true })
  el.addEventListener('touchstart', onTouchStart as EventListener, { passive: true })
  el.addEventListener('touchend', onTouchEnd as EventListener, { passive: true })
  return () => {
    el.removeEventListener('wheel', onWheel as EventListener)
    el.removeEventListener('touchstart', onTouchStart as EventListener)
    el.removeEventListener('touchend', onTouchEnd as EventListener)
  }
}

/**
 * Switches screens with a sideways two-finger swipe (or touch swipe) and profiles with an up/down one. `enabled`
 * is false while Studio is open or the canvas is not shown. Typing never triggers it.
 */
export function useScreenNav(enabled: boolean) {
  const count = useWorkspace((s) => s.screenOrder.length)
  const nav = APP_NAV
  const profileCount = useProfiles((s) => s.index?.profiles.length ?? 0)
  const active = enabled && (count > 1 || (nav.profiles && profileCount > 1))
  useEffect(() => void loadProfiles(), [])

  useEffect(() => {
    if (!active) return
    // Without this, a sideways swipe could also trigger the browser's back/forward gesture.
    const html = document.documentElement
    const prev = html.style.overscrollBehaviorX
    html.style.overscrollBehaviorX = 'none'
    const detach = attachScreenNav(window, nav, {
      step: count > 1 ? screenActions.step : () => {},
      stepProfile: profileCount > 1 ? (d) => void stepProfile(d) : undefined,
    })
    return () => {
      html.style.overscrollBehaviorX = prev
      detach()
    }
  }, [active, nav, count, profileCount])
}
