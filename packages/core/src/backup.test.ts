import { describe, expect, it } from 'vitest'
import { MAX_BACKUP_BYTES, parseBackup } from './backup'
import { buildExport, createWorkspace, EXPORT_FORMAT, WORKSPACE_VERSION } from './workspace'

const current = createWorkspace(0)
const file = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    format: EXPORT_FORMAT,
    schemaVersion: WORKSPACE_VERSION,
    exportedAt: '2026-11-23T00:00:00.000Z',
    data: current,
    ...over,
  })

describe('parseBackup', () => {
  it('old backups without analog options load with defaults', () => {
    const { analogStyle: _a, analogHands: _h, analogSeconds: _s, analogSweep: _w, ...old } = current
    const r = parseBackup(file({ data: old }), current)
    expect(r.ok && [r.workspace.analogStyle, r.workspace.analogHands, r.workspace.analogSeconds]).toEqual(['classic', 'slim', true])
    const bad = parseBackup(file({ data: { ...current, analogStyle: 'nope' } }), current)
    expect(bad.ok && bad.workspace.analogStyle).toBe('classic')
  })
  it('round-trips: export then import gives back the same workspace', () => {
    const mine = { ...createWorkspace(5), name: 'Ada', note: 'hello', accent: 'tide' as const }
    const r = parseBackup(JSON.stringify(buildExport(mine)), current)
    expect(r.ok && r.workspace).toEqual(mine)
  })

  it('keeps fields this version does not know about', () => {
    const r = parseBackup(file({ data: { ...current, futureThing: { a: 1 } } }), current)
    expect(r.ok && (r.workspace as Record<string, unknown>).futureThing).toEqual({ a: 1 })
  })

  it('upgrades an older version', () => {
    const old = { ...current, clockFont: 'modern' }
    const r = parseBackup(file({ schemaVersion: 2, data: old }), current)
    expect(r.ok && r.workspace.clockFont).toBe('system')
    expect(r.ok && r.preview.fromVersion).toBe(2)
  })

  it('reports counts against the current workspace', () => {
    const r = parseBackup(file({ data: { ...current, tasks: [] } }), current)
    expect(r.ok && r.preview.sections.find((s) => s.label === 'Tasks')).toEqual({
      label: 'Tasks',
      incoming: 0,
      current: current.tasks.length,
    })
  })

  it('warns when items could not be read, and skips them', () => {
    const data = { ...current, tasks: [{ id: 't', title: 'ok', done: false, createdAt: 1 }, 'junk', { nope: true }] }
    const r = parseBackup(file({ data }), current)
    expect(r.ok && r.workspace.tasks).toHaveLength(1)
    expect(r.ok && r.preview.warnings).toEqual(['2 tasks could not be read and were skipped.'])
  })

  it('uses the singular when exactly one item was dropped', () => {
    const data = { ...current, tasks: [{ id: 't', title: 'ok', done: false, createdAt: 1 }, 'junk'] }
    const r = parseBackup(file({ data }), current)
    expect(r.ok && r.preview.warnings).toEqual(['1 task could not be read and was skipped.'])
  })

  it('does not warn about duplicate widget ids it merely tidied', () => {
    const r = parseBackup(file({ data: { ...current, enabled: ['tasks', 'tasks', 'focus'] } }), current)
    expect(r.ok && r.preview.warnings).toEqual([])
  })

  it.each([
    ['not json', '{nope', 'not-json'],
    ['array', '[]', 'not-a-backup'],
    ['wrong format', JSON.stringify({ format: 'other', schemaVersion: 1, data: {} }), 'not-a-backup'],
    ['no version', file({ schemaVersion: undefined }), 'invalid-version'],
    ['fractional version', file({ schemaVersion: 1.5 }), 'invalid-version'],
    ['zero version', file({ schemaVersion: 0 }), 'invalid-version'],
    ['newer version', file({ schemaVersion: WORKSPACE_VERSION + 1 }), 'newer-version'],
    ['missing data', file({ data: undefined }), 'no-data'],
    ['array data', file({ data: [] }), 'no-data'],
  ])('rejects %s', (_n, text, code) => {
    const r = parseBackup(text, current)
    expect(!r.ok && r.error.code).toBe(code)
  })

  it('rejects an oversized file before parsing', () => {
    const r = parseBackup(' '.repeat(MAX_BACKUP_BYTES + 1), current)
    expect(!r.ok && r.error.code).toBe('too-large')
  })

  it('counts bytes, not characters, for the size limit', () => {
    const r = parseBackup('€'.repeat(Math.floor(MAX_BACKUP_BYTES / 3) + 1), current)
    expect(!r.ok && r.error.code).toBe('too-large')
  })

  it('exports carry no secret or cache keys, and an import never reads storage', () => {
    const text = JSON.stringify(buildExport(createWorkspace(1)))
    expect(text).not.toMatch(/stilltab:(secret|cache):/)
    // Hostile file naming those keys is plain data: the result is only a workspace value, nothing is written.
    const r = parseBackup(file({ data: { ...current, 'stilltab:secret:todoist': 'tok' } }), current)
    expect(r.ok).toBe(true)
    if (r.ok) expect(JSON.stringify(r.workspace)).not.toMatch(/stilltab:(secret|cache):/)
  })

  it('never throws on hostile data', () => {
    for (const data of [null, 1, 'x', { tasks: 5, shortcuts: null, enabled: {}, focus: [] }]) {
      expect(() => parseBackup(file({ data }), current)).not.toThrow()
    }
  })
})

describe('fields added later', () => {
  it('an older backup without them shows everything', () => {
    const { showDate: _d, showClock: _c, ...old } = current
    const r = parseBackup(file({ data: old }), current)
    expect(r.ok && [r.workspace.showDate, r.workspace.showClock]).toEqual([true, true])
  })

  it('an older backup without clock face, quote mode or new fonts loads with defaults', () => {
    const { clockFace: _f, quoteMode: _q, ...old } = current
    const r = parseBackup(file({ data: { ...old, clockFont: 'some-future-font' } }), current)
    expect(r.ok && [r.workspace.clockFace, r.workspace.quoteMode, r.workspace.clockFont]).toEqual(['digital', 'daily', 'system'])
  })

  it('keeps the new fonts, analog face and quote mode', () => {
    const r = parseBackup(file({ data: { ...current, clockFont: 'mono', clockFace: 'analog', quoteMode: 'every-tab' } }), current)
    expect(r.ok && [r.workspace.clockFont, r.workspace.clockFace, r.workspace.quoteMode]).toEqual(['mono', 'analog', 'every-tab'])
  })

  it('an older backup gets the default screen transition; a bad one falls back', () => {
    const { screenTransition: _t, ...old } = current
    const r = parseBackup(file({ data: { ...old, screenNav: { swipe: 'vertical' } } }), current)
    expect(r.ok && r.workspace.screenTransition).toBe('slide')
    const kept = parseBackup(file({ data: { ...current, screenTransition: 'fade' } }), current)
    expect(kept.ok && kept.workspace.screenTransition).toBe('fade')
    const bad = parseBackup(file({ data: { ...current, screenTransition: 'spin' } }), current)
    expect(bad.ok && bad.workspace.screenTransition).toBe('slide')
  })

  it('keeps a hidden clock and date', () => {
    const r = parseBackup(file({ data: { ...current, showDate: false, showClock: false } }), current)
    expect(r.ok && [r.workspace.showDate, r.workspace.showClock]).toEqual([false, false])
  })
})

describe('dock, hot corners and idle (added later)', () => {
  it('an older backup without them gets the defaults', () => {
    const { dock: _d, hotCorners: _h, idle: _i, ...old } = current
    const r = parseBackup(file({ data: old }), current)
    expect(r.ok && [r.workspace.dock, r.workspace.hotCorners, r.workspace.idle]).toEqual([
      { position: 'bottom', align: 'right', autoHide: false },
      { topLeft: 'none', topRight: 'none', bottomLeft: 'none', bottomRight: 'none' },
      { minutes: 0, mode: 'quiet' },
    ])
  })

  it('keeps valid values and repairs bad ones field by field', () => {
    const data = {
      ...current,
      dock: { position: 'top', align: 'sideways', autoHide: true },
      hotCorners: { topLeft: 'studio', topRight: 'launch-missiles' },
      idle: { minutes: 9999, mode: 'screensaver' },
    }
    const r = parseBackup(file({ data }), current)
    expect(r.ok && r.workspace.dock).toEqual({ position: 'top', align: 'right', autoHide: true })
    expect(r.ok && r.workspace.hotCorners).toMatchObject({ topLeft: 'studio', topRight: 'none', bottomLeft: 'none' })
    expect(r.ok && r.workspace.idle).toEqual({ minutes: 240, mode: 'screensaver' })
  })
})

describe('customisation fields added later', () => {
  it('an older backup without them imports with defaults', () => {
    const { customCss: _c, tabTitle: _t, tabIcon: _i, tabEmoji: _e, tabTitleShowsTimer: _s, notifyPrefs: _n, ...old } = current
    const r = parseBackup(file({ data: old }), current)
    expect(r.ok && r.workspace.customCss).toBe('')
    expect(r.ok && r.workspace.tabTitle).toBe('New Tab')
    expect(r.ok && r.workspace.tabIcon).toBe('default')
    expect(r.ok && r.workspace.tabTitleShowsTimer).toBe(true)
    expect(r.ok && r.workspace.notifyPrefs).toEqual({ focusDone: true, breakDone: true, focusMessage: '', breakMessage: '' })
  })
  it('sanitizes custom CSS that arrives in a backup', () => {
    const data = { ...current, customCss: '@import url(https://evil.test/a.css);\na{color:red;background:url(http://evil.test/x)}' }
    const r = parseBackup(file({ data }), current)
    expect(r.ok && r.workspace.customCss).not.toContain('evil')
    expect(r.ok && r.workspace.customCss).toContain('color:red')
  })
  it('keeps valid preferences and bounds bad ones', () => {
    const data = {
      ...current,
      tabTitle: 'x'.repeat(200),
      tabIcon: 'nope',
      notifyPrefs: { focusDone: false, focusMessage: 'y'.repeat(200) },
    }
    const r = parseBackup(file({ data }), current)
    expect(r.ok && r.workspace.tabTitle).toHaveLength(60)
    expect(r.ok && r.workspace.tabIcon).toBe('default')
    expect(r.ok && r.workspace.notifyPrefs.focusDone).toBe(false)
    expect(r.ok && r.workspace.notifyPrefs.breakDone).toBe(true)
    expect(r.ok && r.workspace.notifyPrefs.focusMessage).toHaveLength(80)
  })
})

describe('screens (added later)', () => {
  it('an older backup without the fields imports with one screen', () => {
    const { screens: _s, activeScreenId: _a, screenName: _n, screenOrder: _o, ...old } = current
    const r = parseBackup(file({ data: old }), current)
    expect(r.ok && [r.workspace.screens, r.workspace.screenName, r.workspace.screenOrder.length]).toEqual([[], 'Home', 1])
    expect(r.ok && r.preview.sections.find((s) => s.label === 'Screens')?.incoming).toBe(1)
  })
  it('keeps screens and counts them in the preview', () => {
    const data = {
      ...current,
      screens: [{ id: 'b', name: 'Work', pinned: { left: [], right: ['notes'] }, placements: {} }],
      screenOrder: ['screen-1', 'b'],
    }
    const r = parseBackup(file({ data }), current)
    expect(r.ok && r.workspace.screens[0].name).toBe('Work')
    expect(r.ok && r.preview.sections.find((s) => s.label === 'Screens')?.incoming).toBe(2)
  })
})

describe('glass opacity (added later)', () => {
  it('an older backup without it imports with the default', () => {
    const { glassOpacity: _g, ...old } = current
    const r = parseBackup(file({ data: old }), current)
    expect(r.ok && r.workspace.glassOpacity).toBe(current.glassOpacity)
  })
  it('keeps a chosen value through export and import', () => {
    const mine = { ...createWorkspace(0), glassOpacity: 0.5 }
    const r = parseBackup(JSON.stringify(buildExport(mine)), current)
    expect(r.ok && r.workspace.glassOpacity).toBe(0.5)
  })
  it.each([5, 0, -1, 'x', null, Number.NaN])('repairs a bad value (%s) to the default', (bad) => {
    const r = parseBackup(file({ data: { ...current, glassOpacity: bad } }), current)
    expect(r.ok && r.workspace.glassOpacity).toBe(current.glassOpacity)
  })
})
