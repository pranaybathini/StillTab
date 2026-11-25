/**
 * Who has Pro. Pure, so it can be tested without a database. A subscription counts while it is active or trialing,
 * and for a short grace period while a renewal payment is being retried (past_due). A lifetime purchase always counts.
 */
export type SubRow = { status: string; current_period_end: string | null }
export type Plan = 'free' | 'pro'

export const GRACE_MS = 7 * 24 * 60 * 60 * 1000

export function planFor(subs: readonly SubRow[], lifetime: boolean, now = Date.now()): Plan {
  if (lifetime) return 'pro'
  for (const s of subs) {
    const end = s.current_period_end ? Date.parse(s.current_period_end) : NaN
    if (s.status === 'active' || s.status === 'trialing') {
      if (Number.isNaN(end) || end > now) return 'pro'
    }
    if (s.status === 'past_due' && !Number.isNaN(end) && end + GRACE_MS > now) return 'pro'
  }
  return 'free'
}

/** Only relative paths on this site, so a "next" parameter cannot send someone elsewhere after sign-in. */
export const safeNext = (next: string | null | undefined, fallback = '/account'): string =>
  next && /^\/(?!\/)[\w\-./?=&%]*$/.test(next) && !next.includes('\\') ? next : fallback

/** The code the extension makes for linking: 32 random bytes, base64url. */
export const isLinkCode = (code: unknown): code is string => typeof code === 'string' && /^[A-Za-z0-9_-]{43}$/.test(code)
