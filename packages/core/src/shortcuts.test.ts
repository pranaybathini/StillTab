import { describe, expect, it } from 'vitest'
import { cleanFolder, folderNames, groupShortcuts, move, moveBy, slotForPoint, suggestIcon } from './shortcuts'
import type { Shortcut } from './types'

describe('suggestIcon', () => {
  it.each([
    ['https://mail.google.com', 'mail'],
    ['https://calendar.google.com', 'calendar'],
    ['https://www.youtube.com/watch?v=1', 'film'],
    ['https://drive.google.com', 'folder'],
    ['https://open.spotify.com', 'music'],
    ['https://www.theguardian.com', 'newspaper'],
    ['https://github.com/pranay', 'code'],
    ['https://app.slack.com', 'message'],
    ['https://www.amazon.in', 'bag'],
    ['https://en.wikipedia.org', 'book'],
    ['https://www.coursera.org', 'study'],
  ])('%s -> %s', (url, icon) => expect(suggestIcon(url)).toBe(icon))

  it('falls back to a globe for anything unknown', () => {
    expect(suggestIcon('https://example.org')).toBe('globe')
    expect(suggestIcon('')).toBe('globe')
  })

  it('looks at the host only, not the path or query', () => {
    expect(suggestIcon('https://example.org/github?q=spotify')).toBe('globe')
  })

  it('is case-insensitive and tolerates a missing scheme', () => {
    expect(suggestIcon('GitHub.com')).toBe('code')
  })
})

const mk = (ids: string[]): Shortcut[] => ids.map((id) => ({ id, title: id, url: `https://${id}.com` }) as Shortcut)
const order = (l: Shortcut[]) => l.map((s) => s.id).join('')

describe('reorder', () => {
  it('moves forward and backward', () => {
    expect(order(move(mk(['a', 'b', 'c', 'd']), 'a', 2))).toBe('bcad')
    expect(order(move(mk(['a', 'b', 'c', 'd']), 'd', 0))).toBe('dabc')
  })
  it('clamps and ignores unknown ids; same list when unchanged', () => {
    const l = mk(['a', 'b'])
    expect(order(move(l, 'a', 99))).toBe('ba')
    expect(move(l, 'zz', 0)).toBe(l)
    expect(move(l, 'a', 0)).toBe(l)
  })
  it('does not mutate', () => {
    const l = mk(['a', 'b', 'c'])
    move(l, 'a', 2)
    expect(order(l)).toBe('abc')
  })
  it('moveBy stops at the ends', () => {
    const l = mk(['a', 'b', 'c'])
    expect(order(moveBy(l, 'b', 1))).toBe('acb')
    expect(moveBy(l, 'a', -1)).toBe(l)
    expect(moveBy(l, 'c', 1)).toBe(l)
  })
})

describe('slotForPoint', () => {
  const row = (y: number, xs: number[]) => xs.map((x) => ({ x, y, h: 80 }))
  const c = [...row(40, [40, 120, 200]), ...row(140, [40, 120])]
  it('lands before or after the nearest tile on the same row', () => {
    expect(slotForPoint(c, 10, 40)).toBe(0)
    expect(slotForPoint(c, 130, 40)).toBe(2)
    expect(slotForPoint(c, 400, 40)).toBe(3)
  })
  it('prefers the pointer row', () => {
    expect(slotForPoint(c, 500, 140)).toBe(5)
    expect(slotForPoint(c, 10, 140)).toBe(3)
  })
  it('handles an empty list', () => expect(slotForPoint([], 5, 5)).toBe(0))
})

describe('groupShortcuts', () => {
  const sc = (id: string, folder?: string): Shortcut => ({ id, title: id, url: `https://${id}.com`, folder })
  it('shows folders once, at their first member, case-insensitively', () => {
    const out = groupShortcuts([sc('a'), sc('b', 'Work'), sc('c'), sc('d', ' work ')])
    expect(out.map((e) => e.kind)).toEqual(['tile', 'folder', 'tile'])
    const folder = out[1]
    expect(folder.kind === 'folder' && folder.items.map((s) => s.id)).toEqual(['b', 'd'])
    expect(folder.id).toBe('b')
  })
  it('lists folder names and tidies input', () => {
    expect(folderNames([sc('a', 'Work'), sc('b', 'Fun')])).toEqual(['Work', 'Fun'])
    expect(cleanFolder('  ')).toBeUndefined()
    expect(cleanFolder('  a   b ')).toBe('a b')
  })
})
