/** Accepts "github.com" or "https://github.com/x" and returns a safe http(s) URL, or null. */
export const normaliseUrl = (input: string): string | null => {
  const raw = input.trim()
  if (!raw) return null
  // "host:3000" is a host and port, not a scheme.
  const hasScheme = /^[a-z][a-z0-9+.-]*:(?!\d+(\/|$))/i.test(raw)
  const withScheme = hasScheme ? raw : `https://${raw}`
  try {
    const u = new URL(withScheme)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    if (!u.hostname.includes('.') && u.hostname !== 'localhost') return null
    return u.toString()
  } catch {
    return null
  }
}

export const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}
