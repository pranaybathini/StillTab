import { describe, expect, it } from 'vitest'
import {
  assignKeys,
  CUSTOM_NAME_MAX,
  definitionToDraft,
  draftToDefinition,
  emptyDraft,
  MAX_CUSTOM_BLOCKS,
  MAX_CUSTOM_WIDGETS,
  newBlock,
  newCustomId,
  pruneToCatalogue,
  removeCustomWidget,
  sanitizeCustomWidgets,
  saveCustomWidget,
  slugKey,
  validateDraft,
  type WidgetDraft,
} from './customWidgets'
import { parseBackup } from './backup'
import { sanitizeWorkspace } from './schema'
import { buildExport, createWorkspace } from './workspace'
import { toggleEnabled } from './widgets'
import { isCustomWidgetId } from './widgets'
import type { WidgetDefinition } from './widgetDefinition'

const draft = (over: Partial<WidgetDraft> = {}): WidgetDraft => ({
  name: 'Reading',
  icon: 'book',
  description: '',
  blocks: [
    { kind: 'text', variant: 'caption', value: 'Keep it small' },
    { kind: 'line', label: 'Current book', placeholder: 'Title' },
    { kind: 'countdown', label: 'Due back', placeholder: '' },
  ],
  ...over,
})
const make = (id = 'custom:abcd1234', d = draft()): WidgetDefinition => {
  const r = draftToDefinition(d, id)
  if (!r.ok) throw new Error(r.errors.join())
  return r.definition
}

describe('slugKey / assignKeys', () => {
  it('derives safe keys from labels', () => {
    expect(slugKey('Current book!')).toBe('current-book')
    expect(slugKey('Éclair')).toBe('eclair')
    expect(slugKey('日本')).toBe('field')
    expect(slugKey('1st')).toBe('f-1st')
    expect(slugKey('x')).toBe('x-1')
    expect(slugKey('a'.repeat(60)).length).toBeLessThanOrEqual(24)
  })
  it('makes keys unique, also against a countdown date key, and keeps existing ones', () => {
    const keys = assignKeys([
      { kind: 'line', label: 'Goal', placeholder: '' },
      { kind: 'area', label: 'Goal', placeholder: '', tall: false },
      { kind: 'line', label: 'Old name', placeholder: '', key: 'goal-3' },
      { kind: 'countdown', label: 'Goal', placeholder: '' },
    ]).map((b) => (b.kind === 'text' ? '' : b.key))
    expect(keys).toEqual(['goal', 'goal-2', 'goal-3', 'goal-4'])
  })
})

describe('validateDraft', () => {
  it('accepts a good draft', () => {
    const e = validateDraft(draft())
    expect(e.name).toBeUndefined()
    expect(e.block.every((x) => !x)).toBe(true)
  })
  it('limits the name to 1-24 characters', () => {
    expect(validateDraft(draft({ name: '  ' })).name).toBeTruthy()
    expect(validateDraft(draft({ name: 'x'.repeat(CUSTOM_NAME_MAX) })).name).toBeUndefined()
    expect(validateDraft(draft({ name: 'x'.repeat(CUSTOM_NAME_MAX + 1) })).name).toBeTruthy()
  })
  it('limits blocks to 1-6 and requires labels and text', () => {
    expect(validateDraft(draft({ blocks: [] })).blocks).toBeTruthy()
    const many = Array.from({ length: MAX_CUSTOM_BLOCKS + 1 }, () => ({ kind: 'text' as const, variant: 'body' as const, value: 'a' }))
    expect(validateDraft(draft({ blocks: many })).blocks).toBeTruthy()
    const e = validateDraft(draft({ blocks: [newBlock('line'), newBlock('text'), newBlock('countdown'), newBlock('area')] }))
    expect(e.block.every(Boolean)).toBe(true)
  })
})

describe('draftToDefinition', () => {
  it('builds a valid, data-only definition with derived fields', () => {
    const def = make()
    expect(def.icon).toBe('book')
    expect(Object.keys(def.data).sort()).toEqual(['current-book', 'due-back', 'due-back-date'])
    expect(def.data['due-back-date']).toEqual({ kind: 'date' })
    expect(def.blocks.map((b) => b.type)).toEqual(['text', 'lineInput', 'countdown'])
    expect(def.capabilities).toEqual([])
  })
  it('refuses an invalid draft', () => {
    expect(draftToDefinition(emptyDraft(), 'custom:abcd1234').ok).toBe(false)
  })
  it('refuses an id that is not custom', () => {
    expect(draftToDefinition(draft(), 'tasks').ok).toBe(false)
  })
  it('round-trips through the draft and keeps field keys when a label is renamed', () => {
    const def = make()
    const d = definitionToDraft(def)
    const b = d.blocks[1]
    if (b.kind !== 'line') throw new Error('expected line')
    b.label = 'Book I am reading'
    const again = draftToDefinition(d, def.id, 2)
    expect(again.ok && Object.keys(again.definition.data).sort()).toEqual(Object.keys(def.data).sort())
    expect(again.ok && again.definition.version).toBe(2)
  })
  it('stores text as plain data, never markup-capable fields', () => {
    const def = make('custom:abcd1234', draft({ blocks: [{ kind: 'text', variant: 'body', value: '<img src=x onerror=alert(1)>' }] }))
    expect(def.blocks[0]).toMatchObject({ type: 'text', value: '<img src=x onerror=alert(1)>' })
  })
})

describe('ids', () => {
  it('makes short custom ids and avoids taken ones', () => {
    expect(isCustomWidgetId(newCustomId([], () => 'AB12-cd34-ef'))).toBe(true)
    const seq = ['aaaa1111', 'aaaa1111', 'bbbb2222']
    expect(newCustomId(['custom:aaaa1111'], () => seq.shift() as string)).toBe('custom:bbbb2222')
  })
  it('does not treat first-party ids or odd strings as custom', () => {
    for (const id of ['tasks', 'custom:', 'custom:AB', 'custom:a b c d', 'xcustom:abcd']) expect(isCustomWidgetId(id)).toBe(false)
  })
})

describe('sanitizeCustomWidgets', () => {
  it('keeps valid, drops invalid, duplicate, first-party-id and scripted entries', () => {
    const good = make()
    const raw = [
      good,
      good,
      { ...good, id: 'custom:zzzz9999', script: 'alert(1)' },
      { ...good, id: 'tasks' },
      { ...good, id: 'custom:cap00001', capabilities: ['notifications'] },
      { ...good, id: 'custom:cache001', cache: { x: { maxBytes: 5, ttlSeconds: 5 } } },
      'junk',
    ]
    const r = sanitizeCustomWidgets(raw)
    expect(r.widgets).toEqual([good])
    expect(r.dropped).toBe(6)
  })
  it('caps the list', () => {
    const raw = Array.from({ length: MAX_CUSTOM_WIDGETS + 2 }, (_, i) => make(`custom:id${String(i).padStart(4, '0')}`))
    expect(sanitizeCustomWidgets(raw).widgets).toHaveLength(MAX_CUSTOM_WIDGETS)
  })
  it('treats a non-array as empty', () => {
    expect(sanitizeCustomWidgets({}).widgets).toEqual([])
  })
})

describe('workspace edits', () => {
  const base = () => createWorkspace(0)
  const withOne = () => {
    const w = base()
    const def = make()
    return { w: { ...w, ...saveCustomWidget(w, def) }, def }
  }

  it('save adds and enables a widget; the dock order keeps custom ones after first-party', () => {
    const { w, def } = withOne()
    expect(w.customWidgets).toEqual([def])
    expect(w.enabled).toContain(def.id)
    const toggled = toggleEnabled(w, 'countdown')
    expect(toggled.enabled.at(-1)).toBe(def.id)
    const id = def.id
    if (!isCustomWidgetId(id)) throw new Error('expected a custom id')
    expect(toggleEnabled(toggled, id).enabled).not.toContain(id)
  })
  it('refuses a ninth widget but still edits an existing one', () => {
    let s = base() as ReturnType<typeof base>
    for (let i = 0; i < MAX_CUSTOM_WIDGETS; i++) s = { ...s, ...saveCustomWidget(s, make(`custom:w${String(i).padStart(4, '0')}`))! }
    expect(saveCustomWidget(s, make('custom:other999'))).toBeNull()
    expect(saveCustomWidget(s, make('custom:w0001', draft({ name: 'Renamed' })))?.customWidgets[1].name).toBe('Renamed')
  })
  it('editing drops stored values of fields that no longer exist', () => {
    const { w, def } = withOne()
    const s = { ...w, widgetData: { [def.id]: { 'current-book': 'Dune', 'due-back': 'x', gone: 'y' } } }
    const next = saveCustomWidget(s, make(def.id, draft({ blocks: [{ kind: 'line', label: 'Current book', placeholder: '' }] })))
    expect(next?.widgetData[def.id]).toEqual({ 'current-book': 'Dune' })
  })
  it('delete removes data, pin, position and enabled, across parked screens, and leaves others alone', () => {
    const { w, def } = withOne()
    const s = {
      ...w,
      pinned: { left: ['tasks' as const], right: [def.id as `custom:${string}`] },
      placements: { [def.id]: { fx: 0.5, fy: 0.5, w: 300 }, tasks: { fx: 0.1, fy: 0.1, w: 300 } },
      widgetData: { [def.id]: { a: 'b' }, countdown: { label: 'keep' } },
      screens: [
        {
          id: 's2',
          name: 'Two',
          pinned: { left: [def.id as `custom:${string}`], right: [] },
          placements: { [def.id]: { fx: 0, fy: 0, w: 300 } },
        },
      ],
    }
    const r = removeCustomWidget(s, def.id)
    expect(r.customWidgets).toEqual([])
    expect(r.enabled).not.toContain(def.id)
    expect(r.pinned).toEqual({ left: ['tasks'], right: [] })
    expect(Object.keys(r.placements)).toEqual(['tasks'])
    expect(r.widgetData).toEqual({ countdown: { label: 'keep' } })
    expect(r.screens[0].pinned.left).toEqual([])
    expect(r.screens[0].placements).toEqual({})
  })
  it('prunes ids of widgets that no longer exist on load', () => {
    const w = { ...base(), enabled: ['tasks', 'custom:gone0000'], pinned: { left: [], right: ['custom:gone0000'] } }
    const loaded = sanitizeWorkspace(JSON.parse(JSON.stringify(w)), base())
    expect(loaded.enabled).toEqual(['tasks'])
    expect(loaded.pinned.right).toEqual([])
  })
  it('keeps custom ids that exist, through load', () => {
    const { w, def } = withOne()
    const loaded = sanitizeWorkspace(JSON.parse(JSON.stringify({ ...w, pinned: { left: [], right: [def.id] } })), base())
    expect(loaded.customWidgets).toEqual([def])
    expect(loaded.pinned.right).toEqual([def.id])
    expect(pruneToCatalogue(loaded)).toEqual(loaded)
  })
})

describe('backup', () => {
  const current = createWorkspace(0)
  const def = make()
  const mine = { ...current, ...saveCustomWidget(current, def)!, widgetData: { [def.id]: { 'current-book': 'Dune' } } }

  it('round-trips custom widgets and their data', () => {
    const r = parseBackup(JSON.stringify(buildExport(mine)), current)
    expect(r.ok && r.workspace).toEqual(mine)
    expect(r.ok && r.preview.sections.find((s) => s.label === 'Custom widgets')).toEqual({
      label: 'Custom widgets',
      incoming: 1,
      current: 0,
    })
  })
  it('imports an older backup that has no customWidgets field', () => {
    const { customWidgets: _omit, ...old } = current
    const r = parseBackup(JSON.stringify({ ...buildExport(current), data: old }), current)
    expect(r.ok && r.workspace.customWidgets).toEqual([])
    expect(r.ok && r.preview.warnings).toEqual([])
  })
  it('drops an invalid custom widget with a warning and leaves other fields alone', () => {
    const bad = { ...def, id: 'custom:badbad01', blocks: [{ type: 'script', src: 'x' }] }
    const data = { ...mine, name: 'Ada', customWidgets: [def, bad] }
    const r = parseBackup(JSON.stringify({ ...buildExport(mine), data }), current)
    expect(r.ok && r.workspace.customWidgets).toEqual([def])
    expect(r.ok && r.workspace.name).toBe('Ada')
    expect(r.ok && r.preview.warnings).toEqual(['1 custom widgets could not be read and were skipped.'])
  })
  it('prunes pins of widgets the backup lost', () => {
    const data = { ...mine, customWidgets: [], pinned: { left: [], right: [def.id] } }
    const r = parseBackup(JSON.stringify({ ...buildExport(mine), data }), current)
    expect(r.ok && r.workspace.pinned.right).toEqual([])
    expect(r.ok && r.workspace.enabled).not.toContain(def.id)
  })
})
