import { describe, expect, it, vi } from 'vitest'
import { createUndoStack } from './undoStack'

describe('createUndoStack', () => {
  it('undoes the newest removal first and exposes the next one', () => {
    const order: string[] = []
    const s = createUndoStack()
    s.push({ label: 'Tasks', run: () => order.push('Tasks') })
    s.push({ label: 'Focus', run: () => order.push('Focus') })
    expect(s.undo()?.label).toBe('Tasks')
    expect(s.undo()).toBeUndefined()
    expect(order).toEqual(['Focus', 'Tasks'])
    expect(s.size()).toBe(0)
  })
  it('does nothing when empty', () => {
    expect(createUndoStack().undo()).toBeUndefined()
  })
  it('clear forgets everything without running it', () => {
    const run = vi.fn()
    const s = createUndoStack()
    s.push({ label: 'a', run })
    s.clear()
    expect(s.undo()).toBeUndefined()
    expect(run).not.toHaveBeenCalled()
  })
  it('keeps only the most recent steps up to the limit', () => {
    const s = createUndoStack(2)
    for (const l of ['a', 'b', 'c']) s.push({ label: l, run: () => {} })
    expect(s.size()).toBe(2)
    expect(s.undo()?.label).toBe('b')
  })
})
