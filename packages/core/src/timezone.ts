/**
 * Best-effort place from the browser's time zone, so weather can start with no
 * permission and no network lookup of the user's address. A zone name like
 * "Asia/Kolkata" or "America/Argentina/Buenos_Aires" ends in a city; a few
 * zones use an older or non-city name and are mapped explicitly.
 */

const RENAMED: Record<string, string> = {
  'Asia/Calcutta': 'Kolkata',
  'Asia/Saigon': 'Ho Chi Minh City',
  'Asia/Rangoon': 'Yangon',
  'Asia/Katmandu': 'Kathmandu',
  'Europe/Kiev': 'Kyiv',
  'America/Indiana/Indianapolis': 'Indianapolis',
  'America/Argentina/Buenos_Aires': 'Buenos Aires',
  'Atlantic/Faeroe': 'Torshavn',
  'Pacific/Samoa': 'Pago Pago',
}

/** The city a time zone refers to, or undefined when it names none (UTC, Etc/GMT+5, …). */
export const timezoneCity = (zone: string | undefined): string | undefined => {
  if (!zone) return undefined
  if (RENAMED[zone]) return RENAMED[zone]
  if (/^(UTC|GMT|Etc\/)/.test(zone) || !zone.includes('/')) return undefined
  const city = zone.split('/').pop()!.replace(/_/g, ' ').trim()
  return city || undefined
}

/** The time zone the browser reports, or undefined when it cannot say. */
export const browserTimezone = (): string | undefined => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
  } catch {
    return undefined
  }
}

/**
 * Several places share a name ("Kolkata" is fine, "Portland" is not). Prefers the
 * result whose own time zone is the browser's, then the first result.
 */
export const pickByTimezone = <T extends { timezone?: string }>(results: readonly T[], zone: string | undefined): T | undefined =>
  (zone ? results.find((r) => r.timezone === zone) : undefined) ?? results[0]
