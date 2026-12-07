import { describe, expect, it } from 'vitest'
import {
  activateScreen,
  dockWidgets,
  addScreen,
  MAX_SCREENS,
  moveScreen,
  moveWidgetToScreen,
  nextScreen,
  normalizeScreens,
  prevScreen,
  reconcileScreens,
  removeScreen,
  renameScreen,
  screenList,
  screenOfWidget,
  type ScreenState,
  pagePick,
} from './screens'
import { createWorkspace } from './workspace'
import { sanitizeWorkspace } from './schema'
import type { Workspace } from './types'

const base = (): ScreenState => {
  const w = createWorkspace(0)
  return {
    pinned: { left: [], right: ['tasks'] },
    placements: { tasks: { fx: 0.1, fy: 0.2, w: 300 } },
    screens: [],
    activeScreenId: w.activeScreenId,
    screenName: w.screenName,
    screenOrder: w.screenOrder,
    ...pagePick(w),
  }
}
const three = (): ScreenState => {
  let s = addScreen(base(), 'b', 'Work')
  s = addScreen(s, 'c', 'Play')
  return s
}
const names = (s: ScreenState) => screenList(s).map((x) => x.name)

describe('defaults', () => {
  it('a new workspace has one screen called Home', () => {
    const w = createWorkspace(0)
    expect(w.screens).toEqual([])
    expect(screenList(w)).toEqual([{ id: w.activeScreenId, name: 'Home', active: true }])
  })
})

describe('addScreen', () => {
  it('adds an empty parked screen at the end and keeps the active one', () => {
    const s = addScreen(base(), 'b', 'Work')
    expect(names(s)).toEqual(['Home', 'Work'])
    expect(s.activeScreenId).toBe('screen-1')
    expect(s.screens[0]).toEqual({ id: 'b', name: 'Work', pinned: { left: [], right: [] }, placements: {}, page: pagePick(base()) })
  })
  it('names it after its position when no name is given', () => {
    expect(names(addScreen(base(), 'b'))).toEqual(['Home', 'Screen 2'])
  })
  it('stops at the maximum', () => {
    let s = base()
    for (let i = 0; i < 9; i++) s = addScreen(s, `x${i}`)
    expect(s.screenOrder).toHaveLength(MAX_SCREENS)
  })
  it('ignores an id already in use', () => {
    const s = three()
    expect(addScreen(s, 'b')).toBe(s)
  })
  it('does not touch the active data', () => {
    expect(addScreen(base(), 'b').pinned.right).toEqual(['tasks'])
  })
})

describe('renameScreen', () => {
  it('renames the active and a parked screen, trimmed and capped at 20', () => {
    let s = renameScreen(three(), 'screen-1', '  Calm   Home ')
    s = renameScreen(s, 'b', 'x'.repeat(40))
    expect(names(s)).toEqual(['Calm Home', 'x'.repeat(20), 'Play'])
  })
  it('refuses an empty name and unknown ids', () => {
    const s = three()
    expect(renameScreen(s, 'b', '   ')).toBe(s)
    expect(renameScreen(s, 'zzz', 'A')).toBe(s)
  })
})

describe('moveScreen', () => {
  it('reorders without changing which is active', () => {
    const s = moveScreen(three(), 'screen-1', 1)
    expect(names(s)).toEqual(['Work', 'Home', 'Play'])
    expect(s.activeScreenId).toBe('screen-1')
  })
  it('does nothing past either end', () => {
    const s = three()
    expect(moveScreen(s, 'screen-1', -1)).toBe(s)
    expect(moveScreen(s, 'c', 1)).toBe(s)
  })
})

describe('activateScreen', () => {
  it('swaps the active data with the parked data and back, losing nothing', () => {
    let s = three()
    s = {
      ...s,
      screens: s.screens.map((x) =>
        x.id === 'b' ? { ...x, pinned: { left: [], right: ['notes'] }, placements: { notes: { fx: 1, fy: 0, w: 260 } } } : x,
      ),
    }
    const there = activateScreen(s, 'b')
    expect(there.activeScreenId).toBe('b')
    expect(there.screenName).toBe('Work')
    expect(there.pinned.right).toEqual(['notes'])
    expect(there.placements.notes).toBeDefined()
    expect(there.screens.find((x) => x.id === 'screen-1')).toMatchObject({ name: 'Home', pinned: { left: [], right: ['tasks'] } })
    expect(there.screenOrder).toEqual(s.screenOrder)
    const back = activateScreen(there, 'screen-1')
    expect(back.pinned).toEqual(s.pinned)
    expect(back.placements).toEqual(s.placements)
    expect(back.screens).toHaveLength(2)
  })
  it('does nothing for the active or an unknown id', () => {
    const s = three()
    expect(activateScreen(s, 'screen-1')).toBe(s)
    expect(activateScreen(s, 'nope')).toBe(s)
  })
})

describe('nextScreen / prevScreen', () => {
  it('walk the order and stop at the ends (no wrap)', () => {
    let s = three()
    expect(prevScreen(s)).toBeUndefined()
    expect(nextScreen(s)).toBe('b')
    s = activateScreen(s, 'c')
    expect(nextScreen(s)).toBeUndefined()
    expect(prevScreen(s)).toBe('b')
  })
  it('follow the reordered order', () => {
    const s = moveScreen(three(), 'c', -1)
    expect(nextScreen(s)).toBe('c')
  })
})

describe('removeScreen', () => {
  it('cannot remove the last screen', () => {
    const s = base()
    expect(removeScreen(s, 'screen-1')).toBe(s)
  })
  it('removes a parked screen and its widgets become unpinned (not moved)', () => {
    const s = removeScreen(three(), 'b')
    expect(names(s)).toEqual(['Home', 'Play'])
    expect(s.screens.map((x) => x.id)).toEqual(['c'])
  })
  it('removing the active screen lands on the previous one, with its data active', () => {
    let s = activateScreen(three(), 'b')
    s = { ...s, screens: s.screens.map((x) => (x.id === 'screen-1' ? { ...x, pinned: { left: [], right: ['focus'] } } : x)) }
    const r = removeScreen(s, 'b')
    expect(r.activeScreenId).toBe('screen-1')
    expect(r.pinned.right).toEqual(['focus'])
    expect(r.screens.map((x) => x.id)).toEqual(['c'])
    expect(r.screenOrder).toEqual(['screen-1', 'c'])
  })
  it('removing the first active screen lands on the next one', () => {
    const r = removeScreen(three(), 'screen-1')
    expect(r.activeScreenId).toBe('b')
    expect(r.screenName).toBe('Work')
    expect(r.screenOrder).toEqual(['b', 'c'])
    expect(r.pinned).toEqual({ left: [], right: [] })
  })
})

describe('one widget, one screen', () => {
  const withPins = (): ScreenState & { enabled: ReturnType<typeof createWorkspace>['enabled'] } => {
    const s = three()
    return {
      ...s,
      enabled: ['tasks', 'focus', 'notes'],
      screens: s.screens.map((x) =>
        x.id === 'b'
          ? {
              ...x,
              pinned: { left: ['focus'], right: ['tasks'] },
              placements: { focus: { fx: 0, fy: 0, w: 300 }, tasks: { fx: 0, fy: 0, w: 300 } },
            }
          : x,
      ),
    }
  }
  it('screenOfWidget names the other screen', () => {
    expect(screenOfWidget(withPins(), 'focus')).toEqual({ id: 'b', name: 'Work' })
    expect(screenOfWidget(withPins(), 'notes')).toBeUndefined()
  })
  it('reconcile removes widgets pinned on the active screen or turned off, and their placements', () => {
    const w = withPins()
    const out = reconcileScreens({ pinned: w.pinned, enabled: ['tasks', 'notes'], screens: w.screens })
    expect(out[0].pinned).toEqual({ left: [], right: [] })
    expect(out[0].placements).toEqual({})
  })
  it('reconcile keeps screens that are fine, by identity', () => {
    const w = withPins()
    const out = reconcileScreens({ pinned: { left: [], right: ['notes'] }, enabled: w.enabled, screens: w.screens })
    expect(out).toBe(w.screens)
  })
  it('normalize dedupes across screens, active first', () => {
    const w = withPins()
    const out = normalizeScreens(w)
    expect(out.screens[0].pinned).toEqual({ left: ['focus'], right: [] })
  })
})

describe('normalizeScreens (stale or hand-edited data)', () => {
  it('drops duplicate ids, the active id in the parked list, and extras beyond the maximum', () => {
    const s = base()
    const mk = (id: string) => ({ id, name: id, pinned: { left: [], right: [] }, placements: {} })
    const out = normalizeScreens({ ...s, screens: [mk('screen-1'), mk('a'), mk('a'), mk('b'), mk('c'), mk('d'), mk('e')], screenOrder: [] })
    expect(out.screens.map((x) => x.id)).toEqual(['a', 'b', 'c', 'd'])
    expect(out.screenOrder).toEqual(['screen-1', 'a', 'b', 'c', 'd'])
  })
  it('repairs an order with unknown, repeated or missing ids', () => {
    const s = addScreen(base(), 'b')
    const out = normalizeScreens({ ...s, screenOrder: ['ghost', 'b', 'b'] })
    expect(out.screenOrder).toEqual(['b', 'screen-1'])
  })
})

describe('schema', () => {
  const d = createWorkspace(0)
  it('an old workspace without the fields has one screen', () => {
    const { screens: _a, activeScreenId: _b, screenName: _c, screenOrder: _d, ...old } = d
    const w = sanitizeWorkspace(old, d)
    expect(screenList(w)).toEqual([{ id: 'screen-1', name: 'Home', active: true }])
    expect(w.screens).toEqual([])
  })
  it('keeps valid screens and cleans broken ones', () => {
    const w = sanitizeWorkspace(
      {
        ...d,
        screenName: '  A  B ',
        screens: [
          { id: 'b', name: '', pinned: { left: ['nope', 'focus'], right: 5 }, placements: { focus: { fx: 9, fy: 0, w: 300 } } },
          'junk',
          { name: 'no id' },
        ],
      },
      d,
    )
    expect(w.screenName).toBe('A B')
    expect(w.screens).toEqual([
      { id: 'b', name: 'Screen', pinned: { left: ['focus'], right: [] }, placements: { focus: { fx: 1, fy: 0, w: 300 } } },
    ])
    expect(w.screenOrder).toEqual(['screen-1', 'b'])
  })
  it('survives garbage in every screen field', () => {
    const w = sanitizeWorkspace({ ...d, screens: 'x', activeScreenId: 3, screenName: null, screenOrder: {} }, d)
    expect(screenList(w)).toEqual([{ id: 'screen-1', name: 'Home', active: true }])
  })
})

describe('per-screen page settings', () => {
  it('keeps each screen its own switches and starts new ones as a copy', () => {
    let s = addScreen({ ...base(), showSearch: false }, 'b', 'Work')
    expect(s.screens[0]?.page?.showSearch).toBe(false)
    s = activateScreen(s, 'b')
    s = { ...s, showClock: false, showQuote: false }
    s = activateScreen(s, s.screenOrder[0] as string)
    expect(s.showClock).toBe(true)
    expect(s.showQuote).toBe(true)
    s = activateScreen(s, 'b')
    expect(s.showClock).toBe(false)
    expect(s.showQuote).toBe(false)
  })
  it('migrates the old quote "off" mode to the Quote switch', () => {
    const w = sanitizeWorkspace({ quoteMode: 'off' }, createWorkspace(0))
    expect(w.showQuote).toBe(false)
    expect(w.quoteMode).toBe('daily')
  })
})

describe('moveWidgetToScreen', () => {
  it('takes a widget and its position to another screen', () => {
    const s = moveWidgetToScreen(three(), 'tasks', 'b')
    expect(s.pinned.right).toEqual([])
    expect(s.placements.tasks).toBeUndefined()
    expect(s.screens.find((x) => x.id === 'b')?.pinned.right).toEqual(['tasks'])
  })
  it('ignores the active screen, unknown screens and widgets not pinned here', () => {
    const s = three()
    expect(moveWidgetToScreen(s, 'tasks', s.activeScreenId)).toBe(s)
    expect(moveWidgetToScreen(s, 'tasks', 'nope')).toBe(s)
    expect(moveWidgetToScreen(s, 'notes', 'b')).toBe(s)
  })
})

describe('dockWidgets', () => {
  it('leaves out weather and widgets pinned on another screen', () => {
    const screens = [{ id: 'work', name: 'Work', pinned: { left: ['notes'], right: [] }, placements: {} }] as Workspace['screens']
    expect(dockWidgets({ enabled: ['tasks', 'notes', 'weather', 'focus'], screens })).toEqual(['tasks', 'focus'])
  })
})

describe('undoing a removal after switching screens', () => {
  it('brings the widget back on the screen being viewed, never on two screens', async () => {
    const { restoreWidget, toggleEnabled } = await import('./widgets')
    const w = createWorkspace(0)
    const withB = addScreen({ ...base(), pinned: { left: [], right: ['breathe'] }, placements: {} }, 'screen-b', 'B')
    const start = { ...w, ...withB, enabled: ['tasks', 'breathe'] as typeof w.enabled, widgetData: {} }
    // Remove Breathe on Home, then swipe to B before using Undo.
    const removed = { ...start, ...toggleEnabled(start, 'breathe') }
    const onB = { ...removed, ...activateScreen(removed, 'screen-b') }
    const back = { ...onB, ...restoreWidget(onB, start, 'breathe') }
    const screens = reconcileScreens(back)
    const everywhere = [...back.pinned.left, ...back.pinned.right, ...screens.flatMap((s) => [...s.pinned.left, ...s.pinned.right])]
    expect(back.enabled).toContain('breathe')
    expect(everywhere.filter((id) => id === 'breathe')).toHaveLength(1)
  })
})
