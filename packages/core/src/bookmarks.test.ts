import { describe, expect, it } from 'vitest'
import { bookmarkLayout, fuzzyMatch, indexBookmarks, pathTo, searchBookmarks, type BookmarkNode } from './bookmarks'

const link = (id: string, title: string, url: string, dateAdded = 0): BookmarkNode => ({ id, title, url, dateAdded })
const tree: BookmarkNode[] = [
  {
    id: '0',
    title: '',
    children: [
      {
        id: '1',
        title: 'Bookmarks bar',
        children: [
          {
            id: '10',
            title: 'Work',
            children: [{ id: '11', title: 'Deep', children: [link('100', 'Release notes', 'https://vercel.com/docs')] }],
          },
          link('101', 'GitHub', 'https://github.com/'),
          link('102', 'Bookmarklet', 'javascript:alert(1)'),
        ],
      },
    ],
  },
]
const index = indexBookmarks(tree)

describe('indexBookmarks', () => {
  it('counts web bookmarks at any depth and leaves out other schemes', () => {
    expect(index.rootIds).toEqual(['1'])
    expect(index.byId.get('1')!.count).toBe(2)
    expect(index.byId.has('102')).toBe(false)
  })
  it('gives the way to a nested folder', () => {
    expect(pathTo(index, '11').map((f) => f.title)).toEqual(['Bookmarks bar', 'Work', 'Deep'])
  })
})

describe('searching', () => {
  const titles = (q: string) => searchBookmarks(index, q).map((h) => h.item.title)
  it('finds by title, address, folder path and folder name', () => {
    expect(titles('github')).toEqual(['GitHub'])
    expect(titles('vercel')).toEqual(['Release notes'])
    expect(titles('deep release')).toEqual(['Release notes'])
    expect(titles('work')[0]).toBe('Work')
  })
  it('allows letters in order, but not scattered ones', () => {
    expect(titles('gthb')).toEqual(['GitHub'])
    expect(fuzzyMatch('rns', 'r..................n..................s')).toBeNull()
  })
  it('says which characters matched', () => {
    expect(searchBookmarks(index, 'hub')[0].titleRanges).toEqual([[3, 6]])
  })
  it('stays quick over thousands', () => {
    const many = indexBookmarks([
      {
        id: '0',
        title: '',
        children: [
          {
            id: '1',
            title: 'Bar',
            children: Array.from({ length: 10_000 }, (_, i) => link(`x${i}`, `Page ${i}`, `https://site${i}.com/`)),
          },
        ],
      },
    ])
    const start = performance.now()
    expect(searchBookmarks(many, 'page 9999')[0].item.title).toBe('Page 9999')
    expect(performance.now() - start).toBeLessThan(500)
  })
})

describe('layout', () => {
  it('adds the sidebar only when there is room for two panes', () => {
    expect(bookmarkLayout(220, 140)).toBe('list')
    expect(bookmarkLayout(480, 600)).toBe('list')
    expect(bookmarkLayout(600, 180)).toBe('list')
    expect(bookmarkLayout(600, 380)).toBe('twoPane')
  })
})

describe('account and device copies', () => {
  const bar = (id: string, syncing: boolean) => ({ id, title: 'Bookmarks bar', syncing, children: [] })

  it('tells two top folders with one name apart', () => {
    const index = indexBookmarks([{ id: '0', title: '', children: [bar('1', false), bar('9', true)] }])
    expect(index.rootIds.map((id) => index.byId.get(id)!.title)).toEqual(['Bookmarks bar (this device)', 'Bookmarks bar (account)'])
  })

  it('leaves a single one alone', () => {
    const index = indexBookmarks([{ id: '0', title: '', children: [bar('1', true)] }])
    expect(index.byId.get('1')!.title).toBe('Bookmarks bar')
  })
})
