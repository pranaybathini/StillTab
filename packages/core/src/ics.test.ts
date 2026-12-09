import { describe, expect, it } from 'vitest'
import { groupByDay, parseIcs, unescapeText, upcomingEvents } from './ics'

const cal = (...events: string[]) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', ...events.map((e) => `BEGIN:VEVENT\n${e}\nEND:VEVENT`), 'END:VCALENDAR'].join('\r\n')
const local = (y: number, m: number, d: number, h = 0, mi = 0) => new Date(y, m - 1, d, h, mi).getTime()
const NOW = local(2026, 3, 2, 8, 0) // Monday 2026-03-02 08:00 local
const starts = (text: string, now = NOW, days = 7) => upcomingEvents(parseIcs(text), now, days).map((o) => o.start)

describe('parseIcs basics', () => {
  it('reads a UTC event with escaped text and folded lines', () => {
    const t = cal('UID:a\nDTSTART:20260302T100000Z\nDTEND:20260302T110000Z\nSUMMARY:Plan\\, review\\nline two\nLOCATION:Room\n  4\\;B')
    const [e] = parseIcs(t)
    expect(e.summary).toBe('Plan, review\nline two')
    expect(e.location).toBe('Room 4;B')
    const [o] = upcomingEvents([e], Date.UTC(2026, 2, 2, 0, 0), 30)
    expect(o.start).toBe(Date.UTC(2026, 2, 2, 10))
    expect(o.end).toBe(Date.UTC(2026, 2, 2, 11))
  })
  it('unescapes', () => expect(unescapeText('a\\,b\\;c\\\\d\\Ne')).toBe('a,b;c\\d\ne'))
  it('reads a floating time in the local zone', () => {
    expect(starts(cal('UID:f\nDTSTART:20260303T090000\nSUMMARY:x'))).toEqual([local(2026, 3, 3, 9)])
  })
  it('resolves TZID times to the right instant', () => {
    const [o] = upcomingEvents(parseIcs(cal('UID:t\nDTSTART;TZID=America/New_York:20260115T090000\nSUMMARY:x')), Date.UTC(2026, 0, 15), 3)
    expect(o.start).toBe(Date.UTC(2026, 0, 15, 14)) // EST is UTC-5
    const [s] = upcomingEvents(parseIcs(cal('UID:t\nDTSTART;TZID=Europe/Paris:20260715T090000\nSUMMARY:x')), Date.UTC(2026, 6, 15), 3)
    expect(s.start).toBe(Date.UTC(2026, 6, 15, 7)) // CEST is UTC+2
  })
  it('falls back to local for unknown zone names', () => {
    expect(starts(cal('UID:w\nDTSTART;TZID=Mars/Olympus:20260303T090000\nSUMMARY:x'))).toEqual([local(2026, 3, 3, 9)])
  })
  it('maps Windows zone names (Outlook) to the right instant', () => {
    const [o] = upcomingEvents(
      parseIcs(cal('UID:w\nDTSTART;TZID=Eastern Standard Time:20260115T090000\nSUMMARY:x')),
      Date.UTC(2026, 0, 15),
      3,
    )
    expect(o.start).toBe(Date.UTC(2026, 0, 15, 14))
    const [i] = upcomingEvents(
      parseIcs(cal('UID:w\nDTSTART;TZID=India Standard Time:20260115T090000\nSUMMARY:x')),
      Date.UTC(2026, 0, 15),
      3,
    )
    expect(i.start).toBe(Date.UTC(2026, 0, 15, 3, 30))
  })
  it('keeps colons inside quoted parameters', () => {
    expect(parseIcs(cal('UID:q\nDTSTART;X-FOO="a:b";TZID=UTC:20260303T090000\nSUMMARY:Hi: there'))[0].summary).toBe('Hi: there')
  })
  it('uses DURATION when there is no DTEND', () => {
    const [o] = upcomingEvents(parseIcs(cal('UID:d\nDTSTART:20260302T100000Z\nDURATION:PT1H30M\nSUMMARY:x')), Date.UTC(2026, 2, 2), 5)
    expect(o.end - o.start).toBe(90 * 60_000)
  })
  it('drops cancelled events', () => {
    expect(starts(cal('UID:c\nDTSTART:20260303T090000\nSTATUS:CANCELLED\nSUMMARY:x'))).toEqual([])
  })
  it('ignores alarms and time-zone definitions inside the calendar', () => {
    const t = [
      'BEGIN:VCALENDAR',
      'BEGIN:VTIMEZONE',
      'TZID:X',
      'BEGIN:STANDARD',
      'DTSTART:19700101T000000',
      'END:STANDARD',
      'END:VTIMEZONE',
      'BEGIN:VEVENT',
      'UID:1',
      'DTSTART:20260303T090000',
      'SUMMARY:Real',
      'BEGIN:VALARM',
      'SUMMARY:alarm text',
      'DTSTART:20260101T000000',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\n')
    const list = upcomingEvents(parseIcs(t), NOW, 7)
    expect(list.map((o) => o.summary)).toEqual(['Real'])
  })
  it('titles an event with no summary', () => {
    expect(upcomingEvents(parseIcs(cal('UID:n\nDTSTART:20260303T090000')), NOW, 7)[0].summary).toBe('(No title)')
  })
})

describe('malformed input never throws', () => {
  const inputs = [
    '',
    'garbage',
    '\u0000\u0001',
    'BEGIN:VEVENT',
    'BEGIN:VEVENT\nDTSTART:notadate\nEND:VEVENT',
    'BEGIN:VEVENT\nDTSTART:20261301T000000\nEND:VEVENT',
    'BEGIN:VEVENT\nDTSTART:20260230\nEND:VEVENT',
    'END:VEVENT\nEND:VEVENT',
    cal('UID:x\nDTSTART;TZID=Not/AZone:20260303T090000\nRRULE:FREQ=WEEKLY;INTERVAL=abc;COUNT=-3;BYDAY=XX,99ZZ\nEXDATE:zzz'),
    cal('UID:x\nDTSTART:20260303T090000\nRRULE:FREQ=SECONDLY'),
    cal('UID:x\nDTSTART:20260303T090000\nDTEND:garbage\nDURATION:P?\nRRULE:'),
    cal('UID:x\nDTSTART:20260303T090000\nRRULE:FREQ=DAILY;BYDAY=MO;UNTIL=zzz;COUNT=0'),
    cal('UID:x\nDTSTART;VALUE=DATE:20260303\nRRULE:FREQ=MONTHLY;BYMONTHDAY=99,0;BYDAY=5MO'),
  ]
  it.each(inputs.map((t, i) => [i, t]))('input %i', (_i, text) => {
    expect(() => upcomingEvents(parseIcs(text as string), NOW, 7)).not.toThrow()
  })
  it('survives non-strings and very large input', () => {
    expect(parseIcs(undefined as unknown as string)).toEqual([])
    const big = cal(...Array.from({ length: 6000 }, (_, i) => `UID:${i}\nDTSTART:20260303T090000\nSUMMARY:e${i}`))
    expect(parseIcs(big).length).toBe(5000)
  })
})

describe('all-day events', () => {
  it('start at local midnight and end exclusive', () => {
    const [o] = upcomingEvents(parseIcs(cal('UID:a\nDTSTART;VALUE=DATE:20260303\nDTEND;VALUE=DATE:20260304\nSUMMARY:Holiday')), NOW, 7)
    expect(o.allDay).toBe(true)
    expect(o.start).toBe(local(2026, 3, 3))
    expect(o.end).toBe(local(2026, 3, 4))
  })
  it('default to one day, and multi-day ones span', () => {
    const one = upcomingEvents(parseIcs(cal('UID:a\nDTSTART;VALUE=DATE:20260303')), NOW, 7)[0]
    expect(one.end).toBe(local(2026, 3, 4))
    const three = upcomingEvents(parseIcs(cal('UID:b\nDTSTART;VALUE=DATE:20260303\nDTEND;VALUE=DATE:20260306')), NOW, 7)[0]
    expect(three.end).toBe(local(2026, 3, 6))
  })
  it("an all-day event today is still upcoming at 23:00; yesterday's is not", () => {
    const t = cal('UID:a\nDTSTART;VALUE=DATE:20260302\nSUMMARY:today', 'UID:b\nDTSTART;VALUE=DATE:20260301\nSUMMARY:yesterday')
    expect(upcomingEvents(parseIcs(t), local(2026, 3, 2, 23), 7).map((o) => o.summary)).toEqual(['today'])
  })
  it('a multi-day event that began earlier is still shown, grouped under today', () => {
    const t = cal('UID:a\nDTSTART;VALUE=DATE:20260228\nDTEND;VALUE=DATE:20260304\nSUMMARY:trip')
    const g = groupByDay(upcomingEvents(parseIcs(t), NOW, 7), NOW)
    expect(g.map((x) => [x.day, x.offset])).toEqual([['2026-03-02', 0]])
  })
})

describe('window', () => {
  it('excludes finished events, includes in-progress ones, and stops after N days', () => {
    const t = cal(
      'UID:1\nDTSTART:20260302T060000\nDTEND:20260302T070000\nSUMMARY:done',
      'UID:2\nDTSTART:20260302T073000\nDTEND:20260302T093000\nSUMMARY:now',
      'UID:3\nDTSTART:20260308T230000\nSUMMARY:last day',
      'UID:4\nDTSTART:20260309T000000\nSUMMARY:too far',
    )
    expect(upcomingEvents(parseIcs(t), NOW, 7).map((o) => o.summary)).toEqual(['now', 'last day'])
  })
  it('sorts by start', () => {
    const t = cal('UID:2\nDTSTART:20260304T090000\nSUMMARY:b', 'UID:1\nDTSTART:20260303T090000\nSUMMARY:a')
    expect(upcomingEvents(parseIcs(t), NOW, 7).map((o) => o.summary)).toEqual(['a', 'b'])
  })
})

describe('recurrence', () => {
  it('daily with interval', () => {
    expect(starts(cal('UID:r\nDTSTART:20260302T090000\nRRULE:FREQ=DAILY;INTERVAL=2'), NOW, 6)).toEqual(
      [2, 4, 6].map((d) => local(2026, 3, d, 9)),
    )
  })
  it('weekly on several days', () => {
    const t = cal('UID:r\nDTSTART:20260302T090000\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR')
    expect(starts(t, NOW, 7)).toEqual([2, 4, 6].map((d) => local(2026, 3, d, 9)))
  })
  it('weekly every other week', () => {
    const t = cal('UID:r\nDTSTART:20260302T090000\nRRULE:FREQ=WEEKLY;INTERVAL=2')
    expect(starts(t, NOW, 21)).toEqual([local(2026, 3, 2, 9), local(2026, 3, 16, 9)])
  })
  it('COUNT limits the series, counting from the first instance', () => {
    const t = cal('UID:r\nDTSTART:20260225T090000\nRRULE:FREQ=DAILY;COUNT=10')
    expect(starts(t, NOW, 14)).toEqual([2, 3, 4, 5, 6].map((d) => local(2026, 3, d, 9)))
  })
  it('UNTIL ends the series (inclusive, UTC form)', () => {
    const t = cal('UID:r\nDTSTART:20260302T090000Z\nRRULE:FREQ=DAILY;UNTIL=20260304T090000Z')
    expect(starts(t, Date.UTC(2026, 2, 2), 10)).toEqual([2, 3, 4].map((d) => Date.UTC(2026, 2, d, 9)))
  })
  it('UNTIL as a date includes that whole day', () => {
    const t = cal('UID:r\nDTSTART;VALUE=DATE:20260302\nRRULE:FREQ=DAILY;UNTIL=20260303')
    expect(starts(t, NOW, 10)).toEqual([local(2026, 3, 2), local(2026, 3, 3)])
  })
  it('EXDATE removes an instance', () => {
    const t = cal('UID:r\nDTSTART:20260302T090000\nRRULE:FREQ=DAILY;COUNT=4\nEXDATE:20260303T090000')
    expect(starts(t, NOW, 7)).toEqual([2, 4, 5].map((d) => local(2026, 3, d, 9)))
  })
  it('EXDATE on an all-day series, and with a TZID', () => {
    const a = cal('UID:r\nDTSTART;VALUE=DATE:20260302\nRRULE:FREQ=DAILY;COUNT=3\nEXDATE;VALUE=DATE:20260303')
    expect(starts(a, NOW, 7)).toEqual([local(2026, 3, 2), local(2026, 3, 4)])
    const b = cal('UID:r\nDTSTART;TZID=Europe/Paris:20260302T090000\nRRULE:FREQ=DAILY;COUNT=3\nEXDATE;TZID=Europe/Paris:20260303T090000')
    expect(starts(b, Date.UTC(2026, 2, 1), 7)).toEqual([Date.UTC(2026, 2, 2, 8), Date.UTC(2026, 2, 4, 8)])
  })
  it('monthly on the start date skips months without it', () => {
    const t = cal('UID:r\nDTSTART:20260131T090000\nRRULE:FREQ=MONTHLY')
    const feb = starts(t, local(2026, 2, 1), 28)
    expect(feb).toEqual([])
    expect(starts(t, local(2026, 3, 1), 31)).toEqual([local(2026, 3, 31, 9)])
  })
  it('monthly on the second Tuesday and the last Friday', () => {
    const second = cal('UID:r\nDTSTART:20260113T090000\nRRULE:FREQ=MONTHLY;BYDAY=2TU')
    expect(starts(second, local(2026, 3, 1), 31)).toEqual([local(2026, 3, 10, 9)])
    const last = cal('UID:r\nDTSTART:20260130T090000\nRRULE:FREQ=MONTHLY;BYDAY=-1FR')
    expect(starts(last, local(2026, 3, 1), 31)).toEqual([local(2026, 3, 27, 9)])
  })
  it('monthly BYMONTHDAY, including -1 for the last day', () => {
    const t = cal('UID:r\nDTSTART:20260101T090000\nRRULE:FREQ=MONTHLY;BYMONTHDAY=15,-1')
    expect(starts(t, local(2026, 2, 1), 28)).toEqual([local(2026, 2, 15, 9), local(2026, 2, 28, 9)])
  })
  it('yearly (a birthday) and leap-day events', () => {
    const b = cal('UID:r\nDTSTART;VALUE=DATE:19900305\nRRULE:FREQ=YEARLY')
    expect(starts(b, NOW, 7)).toEqual([local(2026, 3, 5)])
    const leap = cal('UID:l\nDTSTART;VALUE=DATE:20240229\nRRULE:FREQ=YEARLY')
    expect(starts(leap, local(2026, 2, 20), 30)).toEqual([])
    expect(starts(leap, local(2028, 2, 20), 30)).toEqual([local(2028, 2, 29)])
  })
  it('an old, endless daily event is cheap and correct', () => {
    const t = cal('UID:r\nDTSTART:20150101T090000\nRRULE:FREQ=DAILY')
    const t0 = Date.now()
    expect(starts(t, NOW, 2)).toEqual([local(2026, 3, 2, 9), local(2026, 3, 3, 9)])
    expect(Date.now() - t0).toBeLessThan(1000)
  })
  it('an edited instance replaces the original; a cancelled one removes it', () => {
    const t = cal(
      'UID:r\nDTSTART:20260302T090000Z\nRRULE:FREQ=DAILY;COUNT=3\nSUMMARY:Standup',
      'UID:r\nRECURRENCE-ID:20260303T090000Z\nDTSTART:20260303T140000Z\nSUMMARY:Standup (moved)',
      'UID:r\nRECURRENCE-ID:20260304T090000Z\nDTSTART:20260304T090000Z\nSTATUS:CANCELLED\nSUMMARY:Standup',
    )
    const o = upcomingEvents(parseIcs(t), Date.UTC(2026, 2, 2), 5)
    expect(o.map((x) => [x.summary, x.start])).toEqual([
      ['Standup', Date.UTC(2026, 2, 2, 9)],
      ['Standup (moved)', Date.UTC(2026, 2, 3, 14)],
    ])
  })
})

describe('daylight saving', () => {
  it('a weekly TZID event keeps its wall-clock time across the change', () => {
    // US clocks go forward on 2026-03-08: 09:00 New York is 14:00Z before and 13:00Z after.
    const t = cal('UID:d\nDTSTART;TZID=America/New_York:20260302T090000\nRRULE:FREQ=WEEKLY')
    expect(starts(t, Date.UTC(2026, 2, 1), 21)).toEqual([Date.UTC(2026, 2, 2, 14), Date.UTC(2026, 2, 9, 13), Date.UTC(2026, 2, 16, 13)])
  })
  it('a UTC event does not move', () => {
    const t = cal('UID:d\nDTSTART:20260302T140000Z\nRRULE:FREQ=WEEKLY')
    expect(starts(t, Date.UTC(2026, 2, 1), 21)).toEqual([2, 9, 16].map((d) => Date.UTC(2026, 2, d, 14)))
  })
  it('an event inside the skipped hour lands after it, not on a wrong day', () => {
    const [o] = upcomingEvents(parseIcs(cal('UID:g\nDTSTART;TZID=America/New_York:20260308T023000\nSUMMARY:x')), Date.UTC(2026, 2, 7), 5)
    expect(o.start).toBeGreaterThanOrEqual(Date.UTC(2026, 2, 8, 6, 30))
    expect(o.start).toBeLessThanOrEqual(Date.UTC(2026, 2, 8, 7, 30))
  })
})

describe('groupByDay', () => {
  it('labels today and tomorrow by offset and keeps order', () => {
    const t = cal(
      'UID:1\nDTSTART:20260302T100000\nSUMMARY:a',
      'UID:2\nDTSTART:20260303T100000\nSUMMARY:b',
      'UID:3\nDTSTART:20260305T100000\nSUMMARY:c',
    )
    const g = groupByDay(upcomingEvents(parseIcs(t), NOW, 7), NOW)
    expect(g.map((x) => [x.day, x.offset, x.items.length])).toEqual([
      ['2026-03-02', 0, 1],
      ['2026-03-03', 1, 1],
      ['2026-03-05', 3, 1],
    ])
  })
})
