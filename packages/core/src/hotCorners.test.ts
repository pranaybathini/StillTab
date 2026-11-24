import { describe, expect, it, vi } from 'vitest'
import { CORNER_DWELL_MS, cornerAt, createDwell } from './hotCorners'

const view = { w: 1000, h: 600 }

describe('cornerAt', () => {
  it('finds each corner and nothing elsewhere', () => {
    expect(cornerAt(2, 2, view)).toBe('topLeft')
    expect(cornerAt(998, 3, view)).toBe('topRight')
    expect(cornerAt(1, 598, view)).toBe('bottomLeft')
    expect(cornerAt(1000, 600, view)).toBe('bottomRight')
    expect(cornerAt(500, 300, view)).toBeNull()
    expect(cornerAt(500, 2, view)).toBeNull()
    expect(cornerAt(30, 2, view)).toBeNull()
  })
  it('ignores points outside the viewport', () => {
    expect(cornerAt(-1, 5, view)).toBeNull()
  })
})

describe('createDwell', () => {
  const setup = () => {
    vi.useFakeTimers()
    const fire = vi.fn()
    const arm = vi.fn()
    return { fire, arm, dwell: createDwell(fire, arm) }
  }

  it('fires after resting for the dwell time', () => {
    const { fire, arm, dwell } = setup()
    dwell.set('topLeft')
    vi.advanceTimersByTime(CORNER_DWELL_MS - 1)
    expect(fire).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(fire).toHaveBeenCalledWith('topLeft')
    expect(arm).toHaveBeenLastCalledWith(null)
  })

  it('does nothing on a drive-by', () => {
    const { fire, dwell } = setup()
    dwell.set('topRight')
    vi.advanceTimersByTime(100)
    dwell.set(null)
    vi.advanceTimersByTime(1000)
    expect(fire).not.toHaveBeenCalled()
  })

  it('fires once per visit and again after re-entering', () => {
    const { fire, dwell } = setup()
    dwell.set('topLeft')
    vi.advanceTimersByTime(2000)
    dwell.set('topLeft')
    vi.advanceTimersByTime(2000)
    expect(fire).toHaveBeenCalledTimes(1)
    dwell.set(null)
    dwell.set('topLeft')
    vi.advanceTimersByTime(CORNER_DWELL_MS)
    expect(fire).toHaveBeenCalledTimes(2)
  })

  it('moving to another corner restarts the wait', () => {
    const { fire, dwell } = setup()
    dwell.set('topLeft')
    vi.advanceTimersByTime(200)
    dwell.set('bottomRight')
    vi.advanceTimersByTime(200)
    expect(fire).not.toHaveBeenCalled()
    vi.advanceTimersByTime(100)
    expect(fire).toHaveBeenCalledWith('bottomRight')
  })
})
