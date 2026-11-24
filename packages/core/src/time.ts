/** yyyy-mm-dd in the local time zone. */
export const dayKey = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** mm:ss, rounding partial seconds up so a timer never shows 00:00 while time remains. */
export const formatDuration = (ms: number): string => {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** Parses "25", "25:30" or "1:05:00" into minutes. Returns null for anything else. */
export const parseMinutes = (raw: string): number | null => {
  const parts = raw
    .trim()
    .split(':')
    .map((p) => p.trim())
  if (parts.some((p) => !/^\d+(\.\d+)?$/.test(p))) return null
  const n = parts.map(Number)
  if (n.length === 1) return n[0]
  if (n.length === 2) return n[0] + n[1] / 60
  if (n.length === 3) return n[0] * 60 + n[1] + n[2] / 60
  return null
}

const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/

/** True for a real calendar date written YYYY-MM-DD (rejects 2026-02-30 and 2026-13-01). */
export const isDayKey = (s: unknown): s is string => {
  if (typeof s !== 'string') return false
  const m = DAY_KEY.exec(s)
  if (!m) return false
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]
}

/**
 * Whole calendar days from `today` to `target` (both YYYY-MM-DD): 0 is today, negative is past.
 * Calendar maths in UTC, so a daylight-saving change never turns 7 days into 6 or 8.
 */
export const daysUntil = (target: string, today: string): number => {
  const ms = (k: string) => {
    const [y, m, d] = k.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((ms(target) - ms(today)) / 86_400_000)
}
