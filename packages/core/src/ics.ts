import { canonicalZone } from './windowsZones'

/**
 * A small iCalendar (RFC 5545) reader for the Calendar widget: enough for real
 * Google / Outlook / Apple feeds. Pure and total: malformed input yields fewer
 * events, never an exception.
 *
 * Supported: VEVENT; DTSTART/DTEND/DURATION (UTC "Z", TZID, floating, all-day
 * VALUE=DATE); line folding; text unescaping; RRULE FREQ=DAILY|WEEKLY|MONTHLY|YEARLY
 * with INTERVAL, COUNT, UNTIL, BYDAY (with ordinals when monthly), BYMONTHDAY;
 * EXDATE; RECURRENCE-ID overrides; STATUS:CANCELLED.
 * Not supported (ignored): VTODO/VJOURNAL, BYSETPOS, BYMONTH, WKST, RDATE, unlisted Windows time-zone names
 * (common ones are mapped in windowsZones.ts; the rest fall back to the viewer's local zone).
 */

type Wall = { y: number; m: number; d: number; h: number; mi: number; s: number }
type Zone = 'UTC' | string | undefined // undefined: floating, read in the viewer's zone
type Weekday = { day: number; n?: number } // day: 0 Sunday .. 6 Saturday

type Rule = {
  freq: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
  interval: number
  count?: number
  until?: number
  byDay: Weekday[]
  byMonthDay: number[]
}

export type IcsEvent = {
  uid: string
  summary: string
  location?: string
  allDay: boolean
  cancelled: boolean
  start: Wall
  zone: Zone
  /** Timed events: length in ms. */
  durationMs: number
  /** All-day events: length in days. */
  days: number
  rule?: Rule
  /** Epoch ms of excluded instances. */
  exdates: number[]
  /** Set on an edited single instance of a recurring event: the original start it replaces. */
  recurrenceId?: number
}

export type Occurrence = {
  uid: string
  summary: string
  location?: string
  allDay: boolean
  /** Epoch ms. All-day events start at local midnight and end (exclusive) at local midnight. */
  start: number
  end: number
}

// ---------- time ----------

const DAY_MS = 86_400_000
const MAX_EVENTS = 5000
const MAX_STEPS = 20_000

const formatters = new Map<string, Intl.DateTimeFormat | null>()
const formatterFor = (zone: string): Intl.DateTimeFormat | null => {
  if (!formatters.has(zone)) {
    try {
      formatters.set(
        zone,
        new Intl.DateTimeFormat('en-US', {
          timeZone: zone,
          hourCycle: 'h23',
          year: 'numeric',
          month: 'numeric',
          day: 'numeric',
          hour: 'numeric',
          minute: 'numeric',
          second: 'numeric',
        }),
      )
    } catch {
      formatters.set(zone, null) // unknown zone name
    }
  }
  return formatters.get(zone) ?? null
}

/** Offset of `zone` from UTC at an instant, in ms. */
const offsetAt = (fmt: Intl.DateTimeFormat, epoch: number): number => {
  const p: Record<string, number> = {}
  for (const part of fmt.formatToParts(new Date(epoch))) if (part.type !== 'literal') p[part.type] = Number(part.value)
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return asUtc - Math.floor(epoch / 1000) * 1000
}

/** The instant a wall-clock time happens in `zone` (DST-correct; a skipped hour moves forward). */
const toEpoch = (w: Wall, zone: Zone): number => {
  const utc = Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi, w.s)
  if (zone === 'UTC') return utc
  const fmt = zone ? formatterFor(zone) : null
  if (!fmt) return new Date(w.y, w.m - 1, w.d, w.h, w.mi, w.s).getTime()
  const first = offsetAt(fmt, utc)
  const guess = utc - first
  const second = offsetAt(fmt, guess)
  return second === first ? guess : utc - second
}

const dayNum = (w: { y: number; m: number; d: number }) => Math.floor(Date.UTC(w.y, w.m - 1, w.d) / DAY_MS)
const fromDayNum = (n: number) => {
  const d = new Date(n * DAY_MS)
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }
}
const weekdayOf = (n: number) => (((n + 4) % 7) + 7) % 7 // day 0 (1970-01-01) was a Thursday
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()

// ---------- lines ----------

type Prop = { name: string; params: Record<string, string>; value: string }

/** Splits on `sep` outside double quotes. */
const splitOutsideQuotes = (s: string, sep: string): string[] => {
  const out: string[] = []
  let cur = ''
  let quoted = false
  for (const ch of s) {
    if (ch === '"') quoted = !quoted
    if (ch === sep && !quoted) {
      out.push(cur)
      cur = ''
    } else cur += ch
  }
  out.push(cur)
  return out
}

const parseProp = (line: string): Prop | null => {
  let quoted = false
  let colon = -1
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') quoted = !quoted
    else if (line[i] === ':' && !quoted) {
      colon = i
      break
    }
  }
  if (colon < 1) return null
  const [name, ...rest] = splitOutsideQuotes(line.slice(0, colon), ';')
  const params: Record<string, string> = {}
  for (const r of rest) {
    const eq = r.indexOf('=')
    if (eq > 0) params[r.slice(0, eq).toUpperCase()] = r.slice(eq + 1).replace(/^"|"$/g, '')
  }
  return { name: name.toUpperCase(), params, value: line.slice(colon + 1) }
}

/** Reverses RFC 5545 text escaping (\n \, \; \\). */
export const unescapeText = (s: string): string => s.replace(/\\([nN,;\\])/g, (_, c: string) => (c === 'n' || c === 'N' ? '\n' : c))

const DATE_TIME = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/

const parseWall = (value: string, params: Record<string, string>): { wall: Wall; allDay: boolean; zone: Zone } | null => {
  const m = DATE_TIME.exec(value.trim())
  if (!m) return null
  const wall: Wall = { y: +m[1], m: +m[2], d: +m[3], h: +(m[4] ?? 0), mi: +(m[5] ?? 0), s: +(m[6] ?? 0) }
  if (wall.m < 1 || wall.m > 12 || wall.d < 1 || wall.d > daysInMonth(wall.y, wall.m) || wall.h > 23 || wall.mi > 59 || wall.s > 60)
    return null
  const allDay = m[4] === undefined || params.VALUE === 'DATE'
  return { wall, allDay, zone: allDay ? undefined : m[7] ? 'UTC' : canonicalZone(params.TZID) }
}

const parseDuration = (v: string): number | null => {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(v.trim())
  if (!m) return null
  const ms = (+(m[2] ?? 0) * 7 + +(m[3] ?? 0)) * DAY_MS + +(m[4] ?? 0) * 3_600_000 + +(m[5] ?? 0) * 60_000 + +(m[6] ?? 0) * 1000
  return m[1] === '-' ? -ms : ms
}

const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

const parseRule = (value: string, start: { wall: Wall; allDay: boolean; zone: Zone }): Rule | undefined => {
  const parts: Record<string, string> = {}
  for (const kv of value.split(';')) {
    const eq = kv.indexOf('=')
    if (eq > 0) parts[kv.slice(0, eq).toUpperCase()] = kv.slice(eq + 1)
  }
  const freq = parts.FREQ?.toUpperCase()
  if (freq !== 'DAILY' && freq !== 'WEEKLY' && freq !== 'MONTHLY' && freq !== 'YEARLY') return undefined
  const interval = Math.max(1, Math.floor(Number(parts.INTERVAL)) || 1)
  const count = parts.COUNT !== undefined && Number(parts.COUNT) >= 0 ? Math.floor(Number(parts.COUNT)) : undefined
  let until: number | undefined
  if (parts.UNTIL) {
    const u = parseWall(parts.UNTIL, {})
    if (u) until = u.allDay ? toEpoch({ ...u.wall, h: 23, mi: 59, s: 59 }, start.zone) : toEpoch(u.wall, u.zone ?? start.zone)
  }
  const byDay: Weekday[] = []
  for (const tok of (parts.BYDAY ?? '').split(',')) {
    const m = /^([+-]?\d{1,2})?(SU|MO|TU|WE|TH|FR|SA)$/i.exec(tok.trim())
    if (m) byDay.push({ day: WEEKDAYS.indexOf(m[2].toUpperCase()), n: m[1] ? Number(m[1]) : undefined })
  }
  const byMonthDay = (parts.BYMONTHDAY ?? '')
    .split(',')
    .map(Number)
    .filter((n) => Number.isInteger(n) && n !== 0 && Math.abs(n) <= 31)
  return { freq, interval, count, until, byDay, byMonthDay }
}

// ---------- parsing ----------

const buildEvent = (props: Prop[]): IcsEvent | null => {
  const first = (name: string) => props.find((p) => p.name === name)
  const dtstart = first('DTSTART')
  const s = dtstart && parseWall(dtstart.value, dtstart.params)
  if (!s) return null

  let durationMs = 0
  let days = 1
  const dtend = first('DTEND')
  const e = dtend && parseWall(dtend.value, dtend.params)
  const dur = first('DURATION') && parseDuration(first('DURATION')!.value)
  if (e) {
    if (s.allDay) days = Math.max(1, dayNum(e.wall) - dayNum(s.wall))
    else durationMs = Math.max(0, toEpoch(e.wall, e.zone ?? s.zone) - toEpoch(s.wall, s.zone))
  } else if (dur !== null && dur !== undefined) {
    if (s.allDay) days = Math.max(1, Math.round(dur / DAY_MS))
    else durationMs = Math.max(0, dur)
  }

  const exdates: number[] = []
  for (const p of props.filter((x) => x.name === 'EXDATE')) {
    for (const v of p.value.split(',')) {
      const x = parseWall(v, p.params)
      if (x) exdates.push(toEpoch(x.wall, x.allDay ? undefined : (x.zone ?? s.zone)))
    }
  }

  const rid = first('RECURRENCE-ID')
  const r = rid && parseWall(rid.value, rid.params)
  const rrule = first('RRULE')
  const loc = first('LOCATION')?.value

  return {
    uid: first('UID')?.value ?? '',
    summary: unescapeText(first('SUMMARY')?.value ?? '').trim() || '(No title)',
    location: loc ? unescapeText(loc).trim() || undefined : undefined,
    allDay: s.allDay,
    cancelled: first('STATUS')?.value.trim().toUpperCase() === 'CANCELLED',
    start: s.wall,
    zone: s.zone,
    durationMs,
    days,
    rule: rrule && !r ? parseRule(rrule.value, s) : undefined,
    exdates,
    recurrenceId: r ? toEpoch(r.wall, r.allDay ? undefined : (r.zone ?? s.zone)) : undefined,
  }
}

/** Reads every VEVENT it can. Never throws; unreadable events are skipped. */
export const parseIcs = (text: string): IcsEvent[] => {
  const events: IcsEvent[] = []
  try {
    const lines = String(text)
      .replace(/\r?\n[ \t]/g, '')
      .split(/\r\n|\n|\r/)
    const stack: string[] = []
    let props: Prop[] = []
    for (const line of lines) {
      const p = parseProp(line)
      if (!p) continue
      if (p.name === 'BEGIN') {
        stack.push(p.value.trim().toUpperCase())
        if (stack.at(-1) === 'VEVENT') props = []
      } else if (p.name === 'END') {
        const name = p.value.trim().toUpperCase()
        if (name === 'VEVENT' && stack.at(-1) === 'VEVENT' && events.length < MAX_EVENTS) {
          try {
            const ev = buildEvent(props)
            if (ev) events.push(ev)
          } catch {
            /* skip this event */
          }
        }
        const at = stack.lastIndexOf(name)
        if (at >= 0) stack.length = at
      } else if (stack.at(-1) === 'VEVENT') props.push(p)
    }
  } catch {
    /* return what was read */
  }
  return events
}

// ---------- recurrence ----------

/** All dates in a month matching the BYDAY / BYMONTHDAY rules, ascending. */
const monthDates = (rule: Rule, y: number, m: number, startDay: number): number[] => {
  const dim = daysInMonth(y, m)
  const out = new Set<number>()
  if (rule.byDay.length) {
    for (const { day, n } of rule.byDay) {
      const matches: number[] = []
      for (let d = 1; d <= dim; d++) if (weekdayOf(dayNum({ y, m, d })) === day) matches.push(d)
      if (n === undefined) matches.forEach((d) => out.add(d))
      else {
        const pick = n > 0 ? matches[n - 1] : matches[matches.length + n]
        if (pick) out.add(pick)
      }
    }
  } else if (rule.byMonthDay.length) {
    for (const n of rule.byMonthDay) {
      const d = n > 0 ? n : dim + n + 1
      if (d >= 1 && d <= dim) out.add(d)
    }
  } else if (startDay <= dim) out.add(startDay)
  return [...out].sort((a, b) => a - b)
}

/** Occurrence dates (as day numbers) in order, starting at the event's own date. */
function* occurrenceDays(rule: Rule, start: Wall): Generator<number> {
  const base = dayNum(start)
  const { interval } = rule
  for (let k = 0; k < MAX_STEPS; k++) {
    if (rule.freq === 'DAILY') {
      const n = base + k * interval
      if (!rule.byDay.length || rule.byDay.some((b) => b.day === weekdayOf(n))) yield n
    } else if (rule.freq === 'WEEKLY') {
      const monday = base - ((weekdayOf(base) + 6) % 7) + k * 7 * interval
      const wanted = rule.byDay.length ? rule.byDay.map((b) => b.day) : [weekdayOf(base)]
      const offsets = wanted.map((d) => (d + 6) % 7).sort((a, b) => a - b)
      for (const o of offsets) if (monday + o >= base) yield monday + o
    } else if (rule.freq === 'MONTHLY') {
      const idx = start.y * 12 + (start.m - 1) + k * interval
      const y = Math.floor(idx / 12)
      const m = (idx % 12) + 1
      for (const d of monthDates(rule, y, m, start.d)) if (dayNum({ y, m, d }) >= base) yield dayNum({ y, m, d })
    } else {
      const y = start.y + k * interval
      if (start.d <= daysInMonth(y, start.m)) yield dayNum({ y, m: start.m, d: start.d })
    }
  }
}

const instanceAt = (ev: IcsEvent, day: number): Occurrence => {
  const date = fromDayNum(day)
  const start = toEpoch({ ...ev.start, ...date }, ev.allDay ? undefined : ev.zone)
  const end = ev.allDay ? toEpoch({ ...ev.start, h: 0, mi: 0, s: 0, ...fromDayNum(day + ev.days) }, undefined) : start + ev.durationMs
  return { uid: ev.uid, summary: ev.summary, location: ev.location, allDay: ev.allDay, start, end }
}

/** Instances of one event that overlap [from, to), skipping `skip(uid, startEpoch)` ones. */
const expand = (ev: IcsEvent, from: number, to: number, skip: (uid: string, start: number) => boolean): Occurrence[] => {
  const out: Occurrence[] = []
  const overlaps = (o: Occurrence) => o.start < to && (o.end > from || (o.end === o.start && o.start >= from))
  if (!ev.rule) {
    const o = instanceAt(ev, dayNum(ev.start))
    return overlaps(o) ? [o] : []
  }
  let n = 0
  // Days well before the window only need counting (COUNT); skipping their time-zone maths keeps old daily events cheap.
  const firstRelevant = Math.floor(from / DAY_MS) - ev.days - 2
  for (const day of occurrenceDays(ev.rule, ev.start)) {
    n++
    if (ev.rule.count !== undefined && n > ev.rule.count) break
    if (day < firstRelevant && ev.rule.until === undefined) continue
    const o = instanceAt(ev, day)
    if (ev.rule.until !== undefined && o.start > ev.rule.until) break
    if (o.start >= to) break
    if (ev.exdates.includes(o.start) || skip(ev.uid, o.start)) continue
    if (overlaps(o)) out.push(o)
  }
  return out
}

const localMidnight = (epoch: number, plusDays = 0): number => {
  const d = new Date(epoch)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + plusDays).getTime()
}

/**
 * Events happening now or later within the next `days` calendar days (today counts as day 1),
 * soonest first. Today's all-day events and events still in progress are included.
 */
export const upcomingEvents = (events: IcsEvent[], now: number, days: number, limit = 200): Occurrence[] => {
  const to = localMidnight(now, Math.max(1, Math.floor(days)))
  const replaced = new Set(events.filter((e) => e.recurrenceId !== undefined).map((e) => `${e.uid}|${e.recurrenceId}`))
  const skip = (uid: string, start: number) => replaced.has(`${uid}|${start}`)
  const out: Occurrence[] = []
  for (const ev of events) {
    if (ev.cancelled) continue
    try {
      out.push(...expand(ev, now, to, skip))
    } catch {
      /* skip this event */
    }
  }
  return out.sort((a, b) => a.start - b.start || a.summary.localeCompare(b.summary)).slice(0, limit)
}

// ---------- grouping ----------

export type DayGroup = {
  /** Local calendar day, YYYY-MM-DD. */
  day: string
  /** 0 today, 1 tomorrow, and so on. */
  offset: number
  items: Occurrence[]
}

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Groups by local start day; an event already under way (started before today) is listed under today. */
export const groupByDay = (items: Occurrence[], now: number): DayGroup[] => {
  const today = localMidnight(now)
  const groups = new Map<string, DayGroup>()
  for (const o of items) {
    const at = Math.max(localMidnight(o.start), today)
    const day = key(new Date(at))
    const g = groups.get(day) ?? { day, offset: Math.round((at - today) / DAY_MS), items: [] }
    g.items.push(o)
    groups.set(day, g)
  }
  return [...groups.values()].sort((a, b) => (a.day < b.day ? -1 : 1))
}
