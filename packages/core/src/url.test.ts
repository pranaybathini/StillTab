import { describe, expect, it } from 'vitest'
import { hostOf, normaliseUrl } from './url'

describe('normaliseUrl', () => {
  it('adds https to bare domains', () => expect(normaliseUrl('github.com')).toBe('https://github.com/'))
  it('keeps explicit http(s) URLs', () => expect(normaliseUrl('http://example.com/a?b=1')).toBe('http://example.com/a?b=1'))
  it('trims whitespace', () => expect(normaliseUrl('  github.com  ')).toBe('https://github.com/'))
  it('allows localhost', () => expect(normaliseUrl('localhost:3000')).toBe('https://localhost:3000/'))
  it('rejects a scheme dressed up as a port', () => expect(normaliseUrl('javascript:1')).toBeNull())
  it.each(['javascript:alert(1)', 'data:text/html,<script>', 'file:///etc/passwd', 'chrome://settings', 'vbscript:x'])(
    'rejects the %s scheme',
    (u) => expect(normaliseUrl(u)).toBeNull(),
  )
  it.each(['', '   ', 'notaurl', 'http://'])('rejects %j', (u) => expect(normaliseUrl(u)).toBeNull())
})

describe('hostOf', () => {
  it('strips www', () => expect(hostOf('https://www.example.com/x')).toBe('example.com'))
  it('returns the input when it is not a URL', () => expect(hostOf('nope')).toBe('nope'))
})
