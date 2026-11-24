import { describe, expect, it } from 'vitest'
import { clearWidgetData, readWidgetData, writeWidgetData } from './widgetData'
import { createWorkspace } from './workspace'
import { parseBackup } from './backup'
import { buildExport } from './workspace'

describe('widget data', () => {
  it('reads undefined for anything missing', () => {
    expect(readWidgetData({}, 'w', 'f')).toBeUndefined()
    expect(readWidgetData({ w: {} }, 'w', 'f')).toBeUndefined()
  })

  it('writes without mutating the input and keeps other widgets and fields', () => {
    const before = { a: { x: 1 }, b: { y: 2 } }
    const after = writeWidgetData(before, 'a', 'z', 3)
    expect(after).toEqual({ a: { x: 1, z: 3 }, b: { y: 2 } })
    expect(before).toEqual({ a: { x: 1 }, b: { y: 2 } })
  })

  it('creates a bucket on first write', () => {
    expect(readWidgetData(writeWidgetData({}, 'new', 'f', 'v'), 'new', 'f')).toBe('v')
  })

  it('clears one widget only, and returns the same object when there is nothing to clear', () => {
    const d = { a: { x: 1 }, b: { y: 2 } }
    expect(clearWidgetData(d, 'a')).toEqual({ b: { y: 2 } })
    expect(clearWidgetData(d, 'nope')).toBe(d)
  })

  it('ignores the prototype chain', () => {
    expect(readWidgetData({}, '__proto__', 'x')).toBeUndefined()
    expect(readWidgetData({}, 'constructor', 'name')).toBeUndefined()
    const written = writeWidgetData({}, '__proto__', 'polluted', true)
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    expect(readWidgetData(written, '__proto__', 'polluted')).toBe(true)
  })

  it('is part of the workspace: defaults empty, and survives an export/import round trip', () => {
    const w = { ...createWorkspace(0), widgetData: writeWidgetData({}, 'habit', 'streak', 4) }
    expect(createWorkspace(0).widgetData).toEqual({})
    const r = parseBackup(JSON.stringify(buildExport(w)), createWorkspace(0))
    expect(r.ok && r.workspace.widgetData).toEqual({ habit: { streak: 4 } })
  })

  it('a malformed bucket in a backup is dropped, not crashed on', () => {
    const bad = { ...createWorkspace(0), widgetData: { ok: { a: 1 }, broken: 'x', arr: [1] } }
    const r = parseBackup(JSON.stringify({ format: 'stilltab.workspace', schemaVersion: 3, data: bad }), createWorkspace(0))
    expect(r.ok && r.workspace.widgetData).toEqual({ ok: { a: 1 } })
  })
})

describe('placements in the workspace', () => {
  const load = (placements: unknown) =>
    parseBackup(
      JSON.stringify({ format: 'stilltab.workspace', schemaVersion: 3, data: { ...createWorkspace(0), placements } }),
      createWorkspace(0),
    )

  it('defaults to none and survives a round trip', () => {
    expect(createWorkspace(0).placements).toEqual({})
    const p = { tasks: { fx: 0.2, fy: 0.5, w: 320, h: 300 } }
    expect(load(p).ok && (load(p) as { workspace: { placements: unknown } }).workspace.placements).toEqual(p)
  })

  it('drops unknown widgets and malformed entries, and pulls values into range', () => {
    const r = load({
      nope: { fx: 0, fy: 0, w: 300 },
      focus: 'x',
      tasks: { fx: 5, fy: -1, w: 10, h: 20 },
      notes: { fx: 'a', fy: 0, w: 300 },
    })
    expect(r.ok && r.workspace.placements).toEqual({ tasks: { fx: 1, fy: 0, w: 240, h: 140 } })
  })

  it('tolerates a non-object', () => {
    const r = load('junk')
    expect(r.ok && r.workspace.placements).toEqual({})
  })
})
