import { describe, expect, it } from 'vitest'
import { parseFeedUrl } from './feedUrl'

describe('parseFeedUrl', () => {
  it('accepts a Google secret address and yields its origin pattern', () => {
    const r = parseFeedUrl('  https://calendar.google.com/calendar/ical/me%40x.com/private-abc/basic.ics ')
    expect(r).toEqual({
      ok: true,
      url: 'https://calendar.google.com/calendar/ical/me%40x.com/private-abc/basic.ics',
      origin: 'https://calendar.google.com/*',
    })
  })
  it('treats webcal as https', () => {
    expect(parseFeedUrl('webcal://p01-caldav.icloud.com/published/2/abc')).toMatchObject({
      ok: true,
      origin: 'https://p01-caldav.icloud.com/*',
    })
  })
  it('drops the port from the origin pattern', () => {
    expect(parseFeedUrl('https://example.com:8443/a.ics')).toMatchObject({ ok: true, origin: 'https://example.com/*' })
  })
  it.each(['', '   ', 'not a url', 'http://example.com/a.ics', 'file:///a.ics', 'javascript:alert(1)', 'https://u:p@example.com/a.ics'])(
    'refuses %j',
    (raw) => expect(parseFeedUrl(raw).ok).toBe(false),
  )
})
