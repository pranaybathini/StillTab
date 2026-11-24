import type { Occurrence } from './ics'

export type NextUp =
  | { kind: 'now'; event: Occurrence }
  | { kind: 'soon'; event: Occurrence; inMs: number }
  | { kind: 'all-day'; event: Occurrence }

/**
 * The one event worth a headline: the soonest timed event that has not ended (running now, or starting next),
 * else an all-day event that covers today. `upcoming` is `upcomingEvents` output (soonest first).
 */
export const nextUp = (upcoming: readonly Occurrence[], now: number): NextUp | undefined => {
  const timed = upcoming.filter((o) => !o.allDay && o.end > now).sort((a, b) => a.start - b.start)
  const t = timed[0]
  if (t) return t.start <= now ? { kind: 'now', event: t } : { kind: 'soon', event: t, inMs: t.start - now }
  const a = upcoming.find((o) => o.allDay && o.start <= now && o.end > now)
  return a ? { kind: 'all-day', event: a } : undefined
}

/** "in 5 min", "in 2 h 10 min", "in 3 days". Rounds up to the minute so it never says "in 0 min" early. */
export const untilLabel = (ms: number): string => {
  const mins = Math.max(1, Math.ceil(ms / 60_000))
  if (mins < 60) return `in ${mins} min`
  if (mins < 24 * 60) {
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return m ? `in ${h} h ${m} min` : `in ${h} h`
  }
  const days = Math.floor(mins / (24 * 60))
  return `in ${days} ${days === 1 ? 'day' : 'days'}`
}

/** One line for a chip or summary: "Standup in 12 min", "Now: Standup", "Holiday today". */
export const nextUpLine = (n: NextUp): string => {
  const title = n.event.summary
  if (n.kind === 'now') return `Now: ${title}`
  if (n.kind === 'all-day') return `${title} today`
  return `${title} ${untilLabel(n.inMs)}`
}
