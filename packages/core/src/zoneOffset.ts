/**
 * Time-zone offsets from real UTC offsets (DST aware, via Intl), so half and quarter hours are kept.
 * Pure: the caller supplies the date; the "from" zone defaults to the browser's own.
 */

const formatters = new Map<string, Intl.DateTimeFormat>()
const formatterFor = (zone: string): Intl.DateTimeFormat => {
  let f = formatters.get(zone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    })
    formatters.set(zone, f)
  }
  return f
}

/** Minutes east of UTC that `zone` is at on `date` (Kolkata +330, New York -240 in summer). */
export const utcOffsetMinutes = (zone: string, date: Date): number => {
  const parts: Record<string, number> = {}
  for (const p of formatterFor(zone).formatToParts(date)) if (p.type !== 'literal') parts[p.type] = Number(p.value)
  const asUtc = Date.UTC(parts.year!, parts.month! - 1, parts.day!, parts.hour! % 24, parts.minute!, parts.second!)
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60_000)
}

/** The browser's own zone name. */
export const localZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone

/** How many minutes `zone` is ahead of (positive) or behind `from` at this moment. */
export const offsetFromMinutes = (zone: string, date: Date, from: string = localZone()): number =>
  utcOffsetMinutes(zone, date) - utcOffsetMinutes(from, date)

/** "+5:30", "-4:30", "+1:00" or "same time". */
export const formatOffset = (minutes: number): string => {
  if (minutes === 0) return 'same time'
  const abs = Math.abs(minutes)
  const h = Math.floor(abs / 60)
  const m = abs % 60
  return `${minutes > 0 ? '+' : '-'}${h}:${String(m).padStart(2, '0')}`
}

export const offsetLabel = (zone: string, date: Date, from?: string): string => formatOffset(offsetFromMinutes(zone, date, from))
