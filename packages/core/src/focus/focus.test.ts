import { describe, expect, it } from 'vitest'
import { createWorkspace } from '../workspace'
import * as focus from './index'

const idle = () => createWorkspace(0).focus
const T0 = 1_000_000

describe('focus timer', () => {
  it('start derives the end from the clock, not from ticks', () => {
    const f = focus.start(idle(), T0)
    expect(f.status).toBe('running')
    expect(f.endsAt).toBe(T0 + 25 * 60_000)
    expect(focus.remainingMs(f, T0 + 60_000)).toBe(24 * 60_000)
  })

  it('remaining time is unaffected by how often the UI re-renders', () => {
    const f = focus.start(idle(), T0)
    expect(focus.remainingMs(f, T0 + 10 * 60_000)).toBe(15 * 60_000)
  })

  it('pause freezes the remaining time and resume continues from it', () => {
    const running = focus.start(idle(), T0)
    const paused = focus.pause(running, T0 + 5 * 60_000)
    expect(paused.status).toBe('paused')
    expect(paused.remainingMs).toBe(20 * 60_000)
    expect(focus.remainingMs(paused, T0 + 99 * 60_000)).toBe(20 * 60_000)

    const resumed = focus.resume(paused, T0 + 30 * 60_000)
    expect(resumed.endsAt).toBe(T0 + 50 * 60_000)
    expect(resumed.remainingMs).toBeUndefined()
  })

  it('pause and resume are no-ops in the wrong state', () => {
    const f = idle()
    expect(focus.pause(f, T0)).toBe(f)
    expect(focus.resume(f, T0)).toBe(f)
  })

  it('never reports negative time and detects completion', () => {
    const f = focus.start(idle(), T0)
    const after = T0 + 26 * 60_000
    expect(focus.remainingMs(f, after)).toBe(0)
    expect(focus.isFinished(f, after)).toBe(true)
    expect(focus.isFinished(f, T0)).toBe(false)
  })

  it('a completed focus session is counted and followed by a short break', () => {
    const done = focus.complete(focus.start(idle(), T0), new Date(2026, 10, 22, 10))
    expect(done.history['2026-11-22']).toBe(1)
    expect(done.mode).toBe('short')
    expect(done.status).toBe('idle')
    expect(done.endsAt).toBeUndefined()
  })

  it('every fourth focus session of the day earns a long break', () => {
    const day = new Date(2026, 10, 22, 10)
    let f = idle()
    const modes: string[] = []
    for (let i = 0; i < 4; i++) {
      f = focus.complete(focus.start({ ...f, mode: 'focus' }, T0), day)
      modes.push(f.mode)
    }
    expect(modes).toEqual(['short', 'short', 'short', 'long'])
  })

  it('finishing a break does not count as a focus session', () => {
    const f = focus.complete(focus.start({ ...idle(), mode: 'short' }, T0), new Date(2026, 10, 22))
    expect(f.history).toEqual({})
    expect(f.mode).toBe('focus')
  })

  it('setMinutes while idle changes the default for the current mode only', () => {
    const f = focus.setMinutes(idle(), 40, T0)
    expect(f.durations).toEqual({ focus: 40, short: 5, long: 15 })
  })

  it('setMinutes while paused sets the time left', () => {
    const paused = focus.pause(focus.start(idle(), T0), T0 + 60_000)
    expect(focus.setMinutes(paused, 10, T0).remainingMs).toBe(10 * 60_000)
  })

  it('setMinutes while running restarts the countdown from now', () => {
    const f = focus.setMinutes(focus.start(idle(), T0), 10, T0 + 5 * 60_000)
    expect(focus.remainingMs(f, T0 + 5 * 60_000)).toBe(10 * 60_000)
    // 5 minutes already elapsed + 10 to go.
    expect(f.plannedMs).toBe(15 * 60_000)
  })

  it('setMinutes clamps to 1–180 minutes', () => {
    expect(focus.setMinutes(idle(), 0, T0).durations.focus).toBe(1)
    expect(focus.setMinutes(idle(), 9999, T0).durations.focus).toBe(180)
  })

  it('changing mode abandons the current run', () => {
    const f = focus.setMode(focus.start(idle(), T0), 'long')
    expect(f).toMatchObject({ mode: 'long', status: 'idle', endsAt: undefined })
  })

  it('detachTask only clears the matching task', () => {
    const f = { ...idle(), taskId: 'a' }
    expect(focus.detachTask(f, 'b')).toBe(f)
    expect(focus.detachTask(f, 'a').taskId).toBeUndefined()
  })

  describe('background completion', () => {
    const running = () => focus.start(idle(), T0)
    const end = T0 + 25 * 60_000

    it('alarmAt only exists while running', () => {
      expect(focus.alarmAt(running())).toBe(end)
      expect(focus.alarmAt(idle())).toBeUndefined()
      expect(focus.alarmAt(focus.pause(running(), T0 + 1))).toBeUndefined()
    })

    it('completeIfDue is idempotent and ignores sessions not yet due', () => {
      const r = running()
      expect(focus.completeIfDue(r, end - 1)).toBe(r)
      const once = focus.completeIfDue(r, end)
      expect(once.status).toBe('idle')
      expect(focus.completeIfDue(once, end + 1000)).toBe(once)
      expect(Object.values(once.history)).toEqual([1])
    })

    it('completeDueInStored completes the persisted workspace once', () => {
      const ws = createWorkspace(0)
      const raw = JSON.stringify({ state: { ...ws, focus: running() }, version: 3 })
      const res = focus.completeDueInStored(raw, ws, end + 5)!
      expect(res.completedMode).toBe('focus')
      const saved = JSON.parse(res.json)
      expect(saved.version).toBe(3)
      expect(saved.state.focus.status).toBe('idle')
      expect(Object.values(saved.state.focus.history)).toEqual([1])
      expect(focus.completeDueInStored(res.json, ws, end + 10)).toBeNull()
    })

    it('completeDueInStored ignores missing, corrupt or not-due data', () => {
      const ws = createWorkspace(0)
      expect(focus.completeDueInStored(null, ws, end)).toBeNull()
      expect(focus.completeDueInStored('{nope', ws, end)).toBeNull()
      expect(focus.completeDueInStored(JSON.stringify({ state: { ...ws, focus: running() }, version: 3 }), ws, end - 1)).toBeNull()
    })
  })
})

describe('stats', () => {
  const now = new Date(2026, 10, 25)
  it('counts the week and the streak', () => {
    const h = { '2026-11-25': 2, '2026-11-24': 1, '2026-11-23': 3, '2026-11-20': 4, '2026-11-10': 9 }
    expect(focus.stats(h, now)).toEqual({ week: 10, streak: 3 })
  })
  it('keeps a streak alive until the day ends', () => {
    expect(focus.stats({ '2026-11-24': 1, '2026-11-23': 1 }, now).streak).toBe(2)
    expect(focus.stats({ '2026-11-22': 1 }, now).streak).toBe(0)
  })
})
