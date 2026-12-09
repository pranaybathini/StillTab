import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FEED_MANIFEST_PATTERNS } from '@stilltab/core'

const cfg = readFileSync(new URL('../../../wxt.config.ts', import.meta.url), 'utf8')
const hosts = /optional_host_permissions:\s*\[([^\]]*)\]/.exec(cfg)?.[1] ?? ''

describe('manifest host permissions stay narrow', () => {
  it('has no broad pattern', () => {
    expect(hosts.trim()).not.toBe('')
    expect(hosts).not.toMatch(/https:\/\/\*\/|<all_urls>|\*:\/\//)
  })
  it('names every calendar host and Todoist, and nothing else', () => {
    const listed = [...hosts.matchAll(/'([^']+)'/g)].map((m) => m[1]).sort()
    expect(listed).toEqual([...FEED_MANIFEST_PATTERNS, 'https://api.todoist.com/*'].sort())
  })
})

const list = (key: string) =>
  [...(new RegExp(`\\b${key}:\\s*\\[([^\\]]*)\\]`).exec(cfg)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1])

describe('ST-01: geolocation', () => {
  it('is a required permission, because Chrome rejects it in optional_permissions', () => {
    expect(list('permissions')).toContain('geolocation')
    expect(list('optional_permissions')).not.toContain('geolocation')
  })
})

describe('ST-02: the privacy page describes every permission', () => {
  const page = readFileSync(new URL('../../../../web/src/app/privacy/page.tsx', import.meta.url), 'utf8').toLowerCase()
  it('names each optional permission by what it reads', () => {
    for (const word of ['tabs', 'bookmarks', 'most-visited', 'notifications', 'geolocation', 'physical location'])
      expect(page).toContain(word)
  })
  it('no longer claims the extension cannot read open tabs', () => {
    expect(page).not.toMatch(/no permission to read[^.]*open tabs/)
  })
})

describe('ST-13: a minimum Chrome version is declared', () => {
  it('is set, and is at least the version the page needs (Tailwind 4, view transitions: 111; text-wrap balance: 114)', () => {
    const v = Number(/minimum_chrome_version:\s*'(\d+)'/.exec(cfg)?.[1])
    expect(v).toBeGreaterThanOrEqual(114)
  })
})
