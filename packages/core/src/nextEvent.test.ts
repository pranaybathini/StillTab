import { describe, expect, it } from 'vitest'
import { parseIcs, upcomingEvents } from './ics'
import { nextUp, nextUpLine, untilLabel } from './nextEvent'
import { parseSupportedFeedUrl } from './feedUrl'

const MIN = 60_000
const o = (summary: string, start: number, end: number, allDay = false) => ({ uid: summary, summary, allDay, start, end })

describe('nextUp', () => {
  const now = 1_000_000_000_000
  it('picks the soonest timed event that has not ended', () => {
    const n = nextUp(
      [o('past', now - 2 * MIN, now - MIN), o('b', now + 20 * MIN, now + 30 * MIN), o('a', now + 5 * MIN, now + 9 * MIN)],
      now,
    )
    expect(n).toMatchObject({ kind: 'soon', inMs: 5 * MIN })
    expect(n && nextUpLine(n)).toBe('a in 5 min')
  })
  it('reports one in progress as now', () => {
    const n = nextUp([o('x', now - MIN, now + MIN)], now)
    expect(n && nextUpLine(n)).toBe('Now: x')
  })
  it('falls back to an all-day event covering today', () => {
    const n = nextUp([o('Holiday', now - 3600_000, now + 3600_000, true), o('Later', now + 86_400_000, now + 2 * 86_400_000, true)], now)
    expect(n && nextUpLine(n)).toBe('Holiday today')
  })
  it('is undefined when nothing applies', () => expect(nextUp([], now)).toBeUndefined())
  it('works on parsed ICS', () => {
    const t =
      'BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:1\nDTSTART:20260302T100000Z\nDTEND:20260302T110000Z\nSUMMARY:Sync\nEND:VEVENT\nEND:VCALENDAR'
    const at = Date.UTC(2026, 2, 2, 9, 30)
    const n = nextUp(upcomingEvents(parseIcs(t), at, 2), at)
    expect(n && nextUpLine(n)).toBe('Sync in 30 min')
  })
})

describe('untilLabel', () => {
  it.each([
    [1000, 'in 1 min'],
    [59 * MIN, 'in 59 min'],
    [60 * MIN, 'in 1 h'],
    [130 * MIN, 'in 2 h 10 min'],
    [26 * 60 * MIN, 'in 1 day'],
    [72 * 60 * MIN, 'in 3 days'],
  ])('%i ms -> %s', (ms, text) => expect(untilLabel(ms)).toBe(text))
})

describe('parseSupportedFeedUrl', () => {
  const g = 'https://calendar.google.com/calendar/ical/me%40x.com/private-abc/basic.ics'
  it('accepts each named provider', () => {
    expect(parseSupportedFeedUrl(g)).toMatchObject({ ok: true, provider: 'google', origin: 'https://calendar.google.com/*' })
    expect(parseSupportedFeedUrl('https://outlook.office365.com/owa/calendar/a/b/calendar.ics')).toMatchObject({
      ok: true,
      provider: 'outlook',
    })
    expect(parseSupportedFeedUrl('https://outlook.live.com/owa/calendar/a/b/calendar.ics')).toMatchObject({ ok: true, provider: 'outlook' })
    expect(parseSupportedFeedUrl('webcal://p01-caldav.icloud.com/published/2/abc')).toMatchObject({
      ok: true,
      provider: 'apple',
      origin: 'https://p01-caldav.icloud.com/*',
    })
    expect(parseSupportedFeedUrl('https://calendar.proton.me/api/calendar/v1/url/x/calendar.ics?CacheKey=a')).toMatchObject({
      ok: true,
      provider: 'proton',
    })
  })
  it('refuses hosts the manifest does not name, without echoing the address', () => {
    const r = parseSupportedFeedUrl('https://evil.example/secret-token/a.ics')
    expect(r.ok).toBe(false)
    expect(JSON.stringify(r)).not.toContain('secret-token')
  })
  it('refuses look-alike hosts', () => {
    expect(parseSupportedFeedUrl('https://calendar.google.com.evil.com/calendar/ical/a/basic.ics').ok).toBe(false)
    expect(parseSupportedFeedUrl('https://evilicloud.com/a.ics').ok).toBe(false)
  })
  it('refuses web-page links', () => {
    expect(parseSupportedFeedUrl('https://outlook.live.com/owa/calendar/a/b/calendar.html').ok).toBe(false)
    expect(parseSupportedFeedUrl('https://calendar.google.com/calendar/u/0/r').ok).toBe(false)
  })
})
