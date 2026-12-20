import { describe, expect, it } from 'vitest'
import { groupBookmarks, suggestGroup } from './bookmarkGroups'

const link = (url: string) => ({ id: url, title: url, url, added: 0, childIds: [], count: 0 })

describe('bookmark groups', () => {
  it('suggests a group from the address, subdomains included', () => {
    expect(suggestGroup('https://www.instagram.com/')).toBe('Social')
    expect(suggestGroup('https://en.wikipedia.org/wiki/Tea')).toBe('Reading')
    expect(suggestGroup('https://docs.google.com/x')).toBe('Work')
    expect(suggestGroup('https://music.youtube.com/')).toBe('Music')
    expect(suggestGroup('https://notinstagram.com/')).toBe('Other')
  })

  it('lets your choice win, and orders built-in, your own, then Other', () => {
    const links = ['https://x.com/', 'https://a.test/', 'https://b.test/', 'https://github.com/'].map(link)
    const groups = groupBookmarks(links, { 'https://a.test/': 'Daily' })
    expect(groups.map((g) => g.name)).toEqual(['Social', 'Code', 'Daily', 'Other'])
    expect(groups[2].links).toHaveLength(1)
  })
})
