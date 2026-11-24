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
