import { describe, expect, it } from 'vitest'
import type { Pinned, WidgetId } from './types'
import { allPinned, nudgePinned as nudge, placePinned as place, restoreWidget, toggleEnabled, togglePinned } from './widgets'

const layout = (enabled: WidgetId[], pinned: Pinned = { left: [], right: [] }) => ({ enabled, pinned })

describe('widget layout', () => {
  it('enabling keeps catalogue order', () => {
    expect(toggleEnabled(layout(['tasks', 'weather']), 'focus').enabled).toEqual(['tasks', 'focus', 'weather'])
  })

  it('disabling a widget also unpins it', () => {
    const next = toggleEnabled(layout(['tasks', 'focus'], { left: ['tasks'], right: ['focus'] }), 'focus')
    expect(next.enabled).toEqual(['tasks'])
    expect(allPinned(next.pinned)).toEqual(['tasks'])
  })

  it('pinning a widget turns it on and puts it on the right', () => {
    const next = togglePinned(layout(['tasks']), 'notes')
    expect(next.enabled).toEqual(['tasks', 'notes'])
    expect(next.pinned.right).toEqual(['notes'])
  })

  it('pinning twice unpins', () => {
    const once = togglePinned(layout([]), 'tasks')
    expect(allPinned(togglePinned(once, 'tasks').pinned)).toEqual([])
  })

  describe('place', () => {
    const p: Pinned = { left: ['tasks', 'focus', 'notes'], right: ['clocks'] }

    it('moves across sides', () => {
      expect(place(p, 'tasks', 'right', 1)).toEqual({ left: ['focus', 'notes'], right: ['clocks', 'tasks'] })
    })

    it('reorders within a side, accounting for the removed item', () => {
      expect(place(p, 'tasks', 'left', 3).left).toEqual(['focus', 'notes', 'tasks'])
      expect(place(p, 'notes', 'left', 0).left).toEqual(['notes', 'tasks', 'focus'])
    })

    it('clamps an out-of-range index', () => {
      expect(place(p, 'clocks', 'left', 99).left).toEqual(['tasks', 'focus', 'notes', 'clocks'])
    })
  })

  describe('nudge', () => {
    const p: Pinned = { left: ['tasks', 'focus'], right: [] }
    it('swaps neighbours', () => expect(nudge(p, 'tasks', 1).left).toEqual(['focus', 'tasks']))
    it('ignores moves past the ends', () => expect(nudge(p, 'tasks', -1)).toBe(p))
    it('ignores widgets that are not pinned', () => expect(nudge(p, 'notes', 1)).toBe(p))
  })
})

describe('copies and enable-and-pin', () => {
  it('recognises copy ids only for multi widgets', async () => {
    const { isInstanceId, isWidgetId, baseOf, makeInstanceId } = await import('./widgets')
    const id = makeInstanceId('embed', 'AB12-cd34-ef')
    expect(id).toBe('embed~ab12cd34ef')
    expect(isInstanceId(id) && isWidgetId(id)).toBe(true)
    expect(baseOf(id)).toBe('embed')
    expect(isWidgetId('tasks~abcd1234')).toBe(false)
  })
  it('turns on and pins in one step, keeping catalogue order', async () => {
    const { enableAndPin } = await import('./widgets')
    const out = enableAndPin({ enabled: ['focus'], pinned: { left: [], right: [] } }, 'embed~abcd1234')
    expect(out.enabled).toEqual(['focus', 'embed~abcd1234'])
    expect(out.pinned.right).toEqual(['embed~abcd1234'])
    expect(enableAndPin(out, 'embed~abcd1234')).toEqual(out)
  })
})

describe('undoing a removal', () => {
  const copy = 'notes~abcd' as WidgetId
  const before = {
    ...layout(['tasks', 'focus', copy], { left: [], right: ['tasks', copy, 'focus'] }),
    placements: { [copy]: { fx: 1, fy: 0, w: 320 } },
    widgetData: { [copy]: { text: 'keep' } },
  }
  const removed = { ...layout(['tasks', 'focus'], { left: [], right: ['tasks', 'focus'] }), placements: {}, widgetData: {} }

  it('puts the widget back where it was, with its data', () => {
    expect(restoreWidget(removed, before, copy)).toEqual(before)
  })
  it('keeps changes made since, and does nothing if the widget is already back', () => {
    const later = { ...removed, enabled: ['tasks', 'focus', 'breathe'] as WidgetId[] }
    expect(restoreWidget(later, before, copy).enabled).toEqual(['tasks', 'focus', 'breathe', copy])
    expect(restoreWidget(before, before, copy)).toBe(before)
  })
  it('does not pin a widget that was only in the dock', () => {
    const docked = { ...before, pinned: { left: [], right: [] }, placements: {} }
    expect(restoreWidget(removed, docked, copy).pinned).toEqual(removed.pinned)
  })
})
