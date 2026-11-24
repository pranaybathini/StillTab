import { describe, expect, it } from 'vitest'
import { defaultScreenNav, profileNav, initialWheel, swipeTouch, swipeWheel, type ScreenNav, type SwipeDir, type WheelState } from './swipe'

/** Feeds events (dx, dy, time) through the decision function and lists the directions fired. */
const run = (events: [dx: number, dy: number, t: number][], blocked = false) => {
  let s: WheelState = initialWheel()
  const fired: [number, SwipeDir][] = []
  for (const [dx, dy, t] of events) {
    const [n, d] = swipeWheel(s, { dx, dy, now: t, blocked })
    s = n
    if (d) fired.push([t, d])
  }
  return fired
}
/** A trackpad stream: 16 ms apart, rising then decaying, like a real flick with inertia. */
const flick = (start: number, sign: 1 | -1, dy = 0): [number, number, number][] =>
  [10, 25, 40, 50, 45, 38, 30, 24, 18, 14, 10, 8, 6, 4, 3, 2, 2, 1, 1].map((v, i) => [sign * v, dy, start + i * 16])

describe('swipeWheel', () => {
  it('one flick with a long inertia tail switches exactly once', () => {
    expect(run(flick(0, 1))).toHaveLength(1)
    expect(run(flick(0, 1))[0][1]).toBe(1)
  })
  it('a negative flick goes to the previous screen', () => {
    expect(run(flick(0, -1))[0][1]).toBe(-1)
  })
  it('a tail that outlasts the cooldown still does not fire again', () => {
    const tail: [number, number, number][] = Array.from({ length: 60 }, (_, i) => [1, 0, 304 + i * 16])
    expect(run([...flick(0, 1), ...tail])).toHaveLength(1)
  })
  it('a second deliberate swipe after a pause switches again', () => {
    const fired = run([...flick(0, 1), ...flick(1200, 1)])
    expect(fired).toHaveLength(2)
  })
  it('a second swipe during the cooldown is ignored', () => {
    const fired = run([...flick(0, 1), ...flick(330, 1)].sort((a, b) => a[2] - b[2]))
    expect(fired).toHaveLength(1)
  })
  it('small drifts below the threshold do nothing', () => {
    expect(
      run([
        [10, 0, 0],
        [10, 0, 16],
        [10, 0, 32],
      ]),
    ).toEqual([])
  })
  it('pauses reset accumulation, so slow drifts never add up', () => {
    expect(
      run([
        [40, 0, 0],
        [30, 0, 500],
        [30, 0, 1000],
      ]),
    ).toEqual([])
  })
  it('a change of direction starts over', () => {
    expect(
      run([
        [50, 0, 0],
        [-50, 0, 16],
        [-20, 0, 32],
      ]),
    ).toEqual([])
  })
  it('mostly vertical scroll is ignored, even with some sideways wobble', () => {
    const ev: [number, number, number][] = Array.from({ length: 30 }, (_, i) => [12, 40, i * 16])
    expect(run(ev)).toEqual([])
  })
  it('vertical movement in the middle of a swipe forgets the partial swipe', () => {
    expect(
      run([
        [50, 0, 0],
        [5, 60, 16],
        [50, 0, 32],
      ]),
    ).toEqual([])
  })
  it('a blocked pointer (input, scroll area) never switches', () => {
    expect(run(flick(0, 1), true)).toEqual([])
  })
  it('a sharply stronger swipe after the cooldown ends the tail and can fire', () => {
    const tail: [number, number, number][] = Array.from({ length: 40 }, (_, i) => [3, 0, 100 + i * 16])
    const strong: [number, number, number][] = [
      [40, 0, 800],
      [60, 0, 816],
    ]
    expect(run([[90, 0, 0], ...tail, ...strong])).toHaveLength(2)
  })
  it('a mouse wheel notch with deltaX 100 switches at once', () => {
    expect(run([[100, 0, 0]])).toEqual([[0, 1]])
  })
})

describe('swipeTouch', () => {
  it('a long horizontal drag switches; finger left means next', () => {
    expect(swipeTouch({ dx: -120, dy: 10, ms: 400 })).toBe(1)
    expect(swipeTouch({ dx: 120, dy: 10, ms: 400 })).toBe(-1)
  })
  it('a short quick flick switches', () => {
    expect(swipeTouch({ dx: -40, dy: 0, ms: 60 })).toBe(1)
  })
  it('a short slow drag does not', () => {
    expect(swipeTouch({ dx: -40, dy: 0, ms: 600 })).toBe(0)
  })
  it('a tiny movement does not, however fast', () => {
    expect(swipeTouch({ dx: -10, dy: 0, ms: 5 })).toBe(0)
  })
  it('a mostly vertical drag does not', () => {
    expect(swipeTouch({ dx: -80, dy: 120, ms: 200 })).toBe(0)
  })
})

const nav = (o: Partial<ScreenNav>): ScreenNav => ({ ...defaultScreenNav(), ...o })
/** Runs wheel events (dx, dy, t) with a config and optional modifiers. */
const runNav = (events: [number, number, number][], n: ScreenNav, mods: { alt?: boolean; shift?: boolean; blocked?: boolean } = {}) => {
  let s: WheelState = initialWheel()
  const fired: SwipeDir[] = []
  for (const [dx, dy, t] of events) {
    const [next, d] = swipeWheel(s, { dx, dy, now: t, ...mods }, n)
    s = next
    if (d) fired.push(d)
  }
  return fired
}
const flickY = (start: number, sign: 1 | -1, dx = 0) => flick(start, sign).map(([v, , t]) => [dx, v, t] as [number, number, number])

describe('screen nav defaults', () => {
  it('are the original behaviour', () => {
    expect(defaultScreenNav()).toEqual({
      swipe: 'horizontal',
      sensitivity: 'normal',
      invert: false,
      wheelModifier: 'none',
      profiles: true,
    })
  })
  it('passing them explicitly changes nothing', () => {
    expect(runNav(flick(0, 1), defaultScreenNav())).toEqual([1])
    expect(runNav([[100, 0, 0]], defaultScreenNav())).toEqual([1])
  })
})

describe('swipe axis', () => {
  it('vertical: a downward wheel stream goes next, upward goes previous', () => {
    expect(runNav(flickY(0, 1), nav({ swipe: 'vertical' }))).toEqual([1])
    expect(runNav(flickY(0, -1), nav({ swipe: 'vertical' }))).toEqual([-1])
  })
  it('vertical ignores sideways swipes, horizontal ignores vertical ones', () => {
    expect(runNav(flick(0, 1), nav({ swipe: 'vertical' }))).toEqual([])
    expect(runNav(flickY(0, 1), nav({ swipe: 'horizontal' }))).toEqual([])
  })
  it('vertical with sideways wobble is still vertical, with strong sideways it is not', () => {
    expect(runNav(flickY(0, 1, 5), nav({ swipe: 'vertical' }))).toEqual([1])
    expect(runNav(flickY(0, 1, 40), nav({ swipe: 'vertical' }))).toEqual([])
  })
  it('a blocked pointer never switches vertically either', () => {
    expect(runNav(flickY(0, 1), nav({ swipe: 'vertical' }), { blocked: true })).toEqual([])
  })
  it('off never switches by swipe', () => {
    expect(runNav(flick(0, 1), nav({ swipe: 'off' }))).toEqual([])
    expect(runNav(flickY(0, 1), nav({ swipe: 'off' }))).toEqual([])
    expect(swipeTouch({ dx: -200, dy: 0, ms: 100 }, nav({ swipe: 'off' }))).toBe(0)
  })
})

describe('invert', () => {
  it('flips wheel and touch directions', () => {
    expect(runNav(flick(0, 1), nav({ invert: true }))).toEqual([-1])
    expect(runNav(flick(0, -1), nav({ invert: true }))).toEqual([1])
    expect(runNav(flickY(0, 1), nav({ swipe: 'vertical', invert: true }))).toEqual([-1])
    expect(swipeTouch({ dx: -120, dy: 0, ms: 400 }, nav({ invert: true }))).toBe(-1)
  })
})

describe('sensitivity', () => {
  const small: [number, number, number][] = [
    [30, 0, 0],
    [30, 0, 16],
  ] // 60 px
  const mid: [number, number, number][] = [
    [40, 0, 0],
    [40, 0, 16],
    [40, 0, 32],
  ] // 120 px
  it('normal needs 80 px, high 45 px, low 140 px', () => {
    expect(runNav(small, nav({ sensitivity: 'normal' }))).toEqual([])
    expect(runNav(small, nav({ sensitivity: 'high' }))).toEqual([1])
    expect(runNav(mid, nav({ sensitivity: 'normal' }))).toEqual([1])
    expect(runNav(mid, nav({ sensitivity: 'low' }))).toEqual([])
    expect(runNav([...mid, [40, 0, 48], [40, 0, 64]], nav({ sensitivity: 'low' }))).toEqual([1])
  })
  it('cooldown scales: a swipe 350 ms later fires on high, not on normal', () => {
    const two = [...flick(0, 1), ...flick(1000, 1)]
    expect(runNav(two, nav({ sensitivity: 'high' }))).toHaveLength(2)
    const quick: [number, number, number][] = [
      [100, 0, 0],
      [100, 0, 350],
    ]
    expect(runNav(quick, nav({ sensitivity: 'high' }))).toHaveLength(2)
    expect(runNav(quick, nav({ sensitivity: 'normal' }))).toHaveLength(1)
    expect(
      runNav(
        [
          [100, 0, 0],
          [100, 0, 500],
        ],
        nav({ sensitivity: 'normal' }),
      ),
    ).toHaveLength(2)
    expect(
      runNav(
        [
          [200, 0, 0],
          [200, 0, 500],
        ],
        nav({ sensitivity: 'low' }),
      ),
    ).toHaveLength(1)
  })
  it('scales touch distance', () => {
    expect(swipeTouch({ dx: -50, dy: 0, ms: 600 }, nav({ sensitivity: 'high' }))).toBe(1)
    expect(swipeTouch({ dx: -50, dy: 0, ms: 600 }, nav({ sensitivity: 'normal' }))).toBe(0)
    expect(swipeTouch({ dx: -80, dy: 0, ms: 600 }, nav({ sensitivity: 'low' }))).toBe(0)
  })
})

describe('touch on the vertical axis', () => {
  it('finger up is next, finger down previous, sideways is ignored', () => {
    const v = nav({ swipe: 'vertical' })
    expect(swipeTouch({ dx: 5, dy: -120, ms: 300 }, v)).toBe(1)
    expect(swipeTouch({ dx: 5, dy: 120, ms: 300 }, v)).toBe(-1)
    expect(swipeTouch({ dx: -120, dy: 5, ms: 300 }, v)).toBe(0)
  })
})

describe('wheel modifier', () => {
  const alt = nav({ wheelModifier: 'alt' })
  it('alt + a mouse notch (deltaY) switches; without alt it does not', () => {
    expect(runNav([[0, 100, 0]], alt, { alt: true })).toEqual([1])
    expect(runNav([[0, -100, 0]], alt, { alt: true })).toEqual([-1])
    expect(runNav([[0, 100, 0]], alt)).toEqual([])
  })
  it('shift + wheel works whether the browser reports deltaY or deltaX', () => {
    const shift = nav({ wheelModifier: 'shift' })
    expect(runNav([[0, 100, 0]], shift, { shift: true })).toEqual([1])
    expect(runNav([[100, 0, 0]], shift, { shift: true })).toEqual([1])
  })
  it('the other modifier does not count', () => {
    expect(runNav([[0, 100, 0]], alt, { shift: true })).toEqual([])
  })
  it('works even when swipe is off, and respects invert and low sensitivity', () => {
    expect(runNav([[0, 100, 0]], nav({ swipe: 'off', wheelModifier: 'alt' }), { alt: true })).toEqual([1])
    expect(runNav([[0, 100, 0]], nav({ wheelModifier: 'alt', invert: true }), { alt: true })).toEqual([-1])
    expect(runNav([[0, 100, 0]], nav({ wheelModifier: 'alt', sensitivity: 'low' }), { alt: true })).toEqual([1])
  })
  it('a blocked pointer (text field) still blocks', () => {
    expect(runNav([[0, 100, 0]], alt, { alt: true, blocked: true })).toEqual([])
  })
})

describe('profile swipes', () => {
  it('use the axis screens do not use, and off when disabled', () => {
    expect(profileNav(defaultScreenNav()).swipe).toBe('vertical')
    expect(profileNav({ ...defaultScreenNav(), swipe: 'vertical' }).swipe).toBe('horizontal')
    expect(profileNav({ ...defaultScreenNav(), swipe: 'off' }).swipe).toBe('vertical')
    expect(profileNav({ ...defaultScreenNav(), profiles: false }).swipe).toBe('off')
  })
})
