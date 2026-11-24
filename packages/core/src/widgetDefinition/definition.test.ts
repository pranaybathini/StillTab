import { describe, expect, it } from 'vitest'
import { defineWidget, parseWidgetDefinition, readField, writeField, BLOCK_TYPES, BLOCK_SCHEMAS } from './index'

const base = {
  schemaVersion: 1,
  id: 'demo',
  version: 1,
  name: 'Demo',
  data: { body: { kind: 'text' } },
  blocks: [{ type: 'textArea', field: 'body', label: 'Body' }],
}
const bad = (patch: object) => parseWidgetDefinition({ ...base, ...patch })

describe('widget definition', () => {
  it('accepts a minimal definition and fills defaults', () => {
    const r = parseWidgetDefinition(base)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.definition.capabilities).toEqual([])
      expect(r.definition.cache).toEqual({})
      expect(r.definition.data.body).toEqual({ kind: 'text', maxLength: 10_000 })
    }
  })

  it('rejects executable or unknown content', () => {
    expect(bad({ script: 'alert(1)' }).ok).toBe(false)
    expect(bad({ blocks: [{ type: 'html', value: '<b>x</b>' }] }).ok).toBe(false)
    expect(bad({ blocks: [{ type: 'iframe', src: 'https://x.test' }] }).ok).toBe(false)
    expect(bad({ blocks: [{ type: 'text', value: 'hi', onClick: 'eval()' }] }).ok).toBe(false)
    expect(bad({ capabilities: ['filesystem'] }).ok).toBe(false)
  })

  it('rejects bad ids, versions and empty or oversized block lists', () => {
    expect(bad({ id: 'Bad Id' }).ok).toBe(false)
    expect(bad({ version: 0 }).ok).toBe(false)
    expect(bad({ schemaVersion: 2 }).ok).toBe(false)
    expect(bad({ blocks: [] }).ok).toBe(false)
    expect(bad({ blocks: Array(13).fill({ type: 'text', value: 'x' }) }).ok).toBe(false)
  })

  it('checks that blocks bind existing, compatible fields', () => {
    expect(bad({ blocks: [{ type: 'textArea', field: 'nope', label: 'x' }] }).ok).toBe(false)
    const r = bad({ data: { body: { kind: 'dailyText' } } })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.join()).toContain('cannot bind')
  })

  it('keeps data and cache names distinct and cache bounded', () => {
    expect(bad({ cache: { body: { maxBytes: 10, ttlSeconds: 60 } } }).ok).toBe(false)
    expect(bad({ cache: { forecast: { maxBytes: 5_000_000, ttlSeconds: 60 } } }).ok).toBe(false)
    expect(bad({ cache: { forecast: { maxBytes: 5_000, ttlSeconds: 60 } } }).ok).toBe(true)
  })

  it('defineWidget throws on invalid input', () => {
    expect(() => defineWidget({ ...base, blocks: [] } as never)).toThrow(/Invalid widget definition "demo"/)
  })

  it('block registry covers every block type exactly once', () => {
    expect(BLOCK_TYPES.sort()).toEqual(['countdown', 'lineInput', 'text', 'textArea'])
    for (const t of BLOCK_TYPES) expect(BLOCK_SCHEMAS[t].shape.type.value).toBe(t)
  })
})

describe('field values', () => {
  it('text round-trips and tolerates junk', () => {
    expect(readField('text', 'hi', 'd')).toBe('hi')
    expect(readField('text', 42, 'd')).toBe('')
    expect(writeField({ kind: 'text', maxLength: 3 }, 'abcdef', 'd')).toBe('abc')
  })

  it('dailyText keeps the legacy { day, text } shape and expires', () => {
    const f = { kind: 'dailyText', maxLength: 280 } as const
    expect(writeField(f, 'Ship it', '2026-11-23')).toEqual({ day: '2026-11-23', text: 'Ship it' })
    expect(readField('dailyText', { day: '2026-11-23', text: 'Ship it' }, '2026-11-23')).toBe('Ship it')
    expect(readField('dailyText', { day: '2026-11-22', text: 'Ship it' }, '2026-11-23')).toBe('')
    expect(readField('dailyText', null, 'd')).toBe('')
  })
})

describe('date field and countdown block', () => {
  const countdown = {
    schemaVersion: 1,
    id: 'countdown',
    version: 1,
    name: 'Countdown',
    data: { label: { kind: 'text', maxLength: 40 }, date: { kind: 'date' } },
    blocks: [{ type: 'countdown', labelField: 'label', dateField: 'date', labelPrompt: 'What are you counting down to?' }],
  }

  it('accepts a countdown bound to a text and a date field', () => {
    expect(parseWidgetDefinition(countdown).ok).toBe(true)
  })

  it('rejects a countdown whose fields are missing or the wrong kind', () => {
    const wrongKind = { ...countdown, data: { label: { kind: 'text' }, date: { kind: 'text' } } }
    const swapped = { ...countdown, blocks: [{ ...countdown.blocks[0], labelField: 'date', dateField: 'label' }] }
    const missing = { ...countdown, blocks: [{ ...countdown.blocks[0], dateField: 'nope' }] }
    for (const bad of [wrongKind, swapped, missing]) expect(parseWidgetDefinition(bad).ok).toBe(false)
  })

  it('date fields store only real dates', () => {
    const f = { kind: 'date' } as const
    expect(writeField(f, '2026-12-25', 'd')).toBe('2026-12-25')
    expect(writeField(f, '2026-02-30', 'd')).toBe('')
    expect(writeField(f, 'soon', 'd')).toBe('')
    expect(readField('date', '2026-12-25', 'd')).toBe('2026-12-25')
    expect(readField('date', 5, 'd')).toBe('')
    expect(readField('date', '2026-02-30', 'd')).toBe('')
  })
})
