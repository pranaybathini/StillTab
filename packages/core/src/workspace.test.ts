import { describe, expect, it } from 'vitest'
import { sanitizeWorkspace } from './schema'
import { applySections, extractSections } from './sync/sections'
import { buildExport, createWorkspace, EXPORT_FORMAT, mergeWorkspace, migrate, WORKSPACE_VERSION } from './workspace'

describe('workspace', () => {
  it('defaults are quiet: a few widgets, none pinned', () => {
    const w = createWorkspace(0)
    expect(w.enabled).toEqual(['tasks', 'focus', 'breathe', 'weather'])
    expect(w.pinned).toEqual({ left: [], right: [] })
  })

  it('createWorkspace returns independent copies', () => {
    const a = createWorkspace(0)
    a.enabled.push('notes')
    expect(createWorkspace(0).enabled).not.toContain('notes')
  })

  describe('migrate', () => {
    it('v1 → v2 converts the flat pin list and drops the old weather city', () => {
      const out = migrate({ pinned: ['tasks'], weatherCity: 'Paris', name: 'Ada' }, 1)
      expect(out.pinned).toEqual({ left: [], right: ['tasks'] })
      expect(out.weatherCity).toBeUndefined()
      expect(out.name).toBe('Ada')
    })

    it('v1 → v2 resets icons on default shortcuts only', () => {
      const out = migrate(
        {
          shortcuts: [
            { id: 's-gmail', title: 'Gmail', url: 'u', icon: 'mail' },
            { id: 'mine', title: 'Mine', url: 'u', icon: 'star' },
          ],
        },
        1,
      ) as { shortcuts: { id: string; icon?: string }[] }
      expect(out.shortcuts[0].icon).toBeUndefined()
      expect(out.shortcuts[1].icon).toBe('star')
    })

    it('leaves a current-version workspace untouched and keeps unknown fields', () => {
      const input = { name: 'Ada', futureField: 1 }
      expect(migrate(input, WORKSPACE_VERSION)).toEqual(input)
    })

    it('tolerates garbage', () => {
      expect(migrate(null, 1)).toEqual({})
    })
  })

  describe('mergeWorkspace', () => {
    it('fills fields added after the data was saved', () => {
      const merged = mergeWorkspace({ focus: { volume: 0.2 } }, createWorkspace(0))
      expect(merged.focus.volume).toBe(0.2)
      expect(merged.focus.durations).toEqual({ focus: 25, short: 5, long: 15 })
    })

    it('a pending location request does not survive a reload', () => {
      const merged = mergeWorkspace({ weather: { unit: 'f', locate: 'pending' } }, createWorkspace(0))
      expect(merged.weather).toMatchObject({ unit: 'f', locate: 'idle' })
    })

    it('keeps a denied location so we stop asking', () => {
      expect(mergeWorkspace({ weather: { locate: 'denied' } }, createWorkspace(0)).weather.locate).toBe('denied')
    })
  })

  it('export carries a format tag, version and timestamp', () => {
    const out = buildExport(createWorkspace(0), new Date('2026-11-23T00:00:00Z'))
    expect(out).toMatchObject({ format: EXPORT_FORMAT, schemaVersion: WORKSPACE_VERSION, exportedAt: '2026-11-23T00:00:00.000Z' })
  })
})

describe('clock typeface', () => {
  it('new workspaces use the system font', () => expect(createWorkspace(0).clockFont).toBe('system'))
  it("v2 → v3 renames 'modern' to 'system' and leaves other choices alone", () => {
    expect(migrate({ clockFont: 'modern' }, 2).clockFont).toBe('system')
    expect(migrate({ clockFont: 'editorial' }, 2).clockFont).toBe('editorial')
  })
})

describe('a new workspace', () => {
  it('starts with no made-up tasks or notes', () => {
    const w = createWorkspace(0)
    expect(w.tasks).toEqual([])
    expect(w.note).toBe('')
  })
})

describe('glass opacity', () => {
  const base = createWorkspace()
  const read = (glassOpacity: unknown) => sanitizeWorkspace({ ...base, glassOpacity }, base).glassOpacity

  it('starts close to the original glass look', () => {
    expect(base.glassOpacity).toBe(0.82)
  })
  it('keeps a value in range and replaces a bad one', () => {
    expect(read(0.5)).toBe(0.5)
    for (const bad of [0.1, 2, Number.NaN, 'half', undefined]) expect(read(bad)).toBe(0.82)
  })
  it('syncs with the rest of the look', () => {
    const look = extractSections({ ...base, glassOpacity: 0.5 }, []).look
    expect(applySections(base, { look }).glassOpacity).toBe(0.5)
  })
})

describe('backgroundSound', () => {
  const base = createWorkspace(0)
  it('is off by default, and anything that is not a boolean falls back to the default', () => {
    expect(base.backgroundSound).toBe(false)
    expect(sanitizeWorkspace({ ...base, backgroundSound: true }, base).backgroundSound).toBe(true)
    expect(sanitizeWorkspace({ ...base, backgroundSound: 'yes' }, base).backgroundSound).toBe(false)
    const { backgroundSound: _gone, ...old } = base
    expect(sanitizeWorkspace(old, base).backgroundSound).toBe(false) // data from before the setting existed
  })
  it('travels with the look section', () => {
    const look = extractSections({ ...base, backgroundSound: true }, []).look
    expect(applySections(base, { look }).backgroundSound).toBe(true)
  })
})
