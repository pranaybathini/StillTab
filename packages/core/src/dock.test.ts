import { describe, expect, it } from 'vitest'
import { DOCK_HIDE_PX, DOCK_REVEAL_PX, dockRevealed } from './dock'

describe('dockRevealed', () => {
  it('reveals near the dock edge only', () => {
    expect(dockRevealed(600 - 10, 600, 'bottom', false)).toBe(true)
    expect(dockRevealed(300, 600, 'bottom', false)).toBe(false)
    expect(dockRevealed(10, 600, 'top', false)).toBe(true)
    expect(dockRevealed(590, 600, 'top', false)).toBe(false)
  })
  it('stays shown a little further out (no flicker at the threshold)', () => {
    const y = 600 - (DOCK_REVEAL_PX + 20)
    expect(dockRevealed(y, 600, 'bottom', false)).toBe(false)
    expect(dockRevealed(y, 600, 'bottom', true)).toBe(true)
    expect(dockRevealed(600 - DOCK_HIDE_PX - 1, 600, 'bottom', true)).toBe(false)
  })
})
