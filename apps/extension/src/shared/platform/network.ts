/**
 * Network access that needs the user's say-so: optional host permissions, one origin at a time, requested
 * from a click and removable. Plus one bounded text fetch. The web build has no permissions API and no host
 * permission model, so there every origin counts as allowed.
 */

type Perms = {
  contains(q: { origins: string[] }): Promise<boolean>
  request(q: { origins: string[] }): Promise<boolean>
  remove(q: { origins: string[] }): Promise<boolean>
}
const perms = (): Perms | undefined => (globalThis as { chrome?: { permissions?: Perms } }).chrome?.permissions

export const hasOrigin = async (origin: string): Promise<boolean> => {
  const p = perms()
  if (!p) return true
  try {
    return await p.contains({ origins: [origin] })
  } catch {
    return false
  }
}

/** Must be called straight from a click handler (no await before it), or the browser refuses. */
export const requestOrigin = async (origin: string): Promise<boolean> => {
  const p = perms()
  if (!p) return true
  try {
    return await p.request({ origins: [origin] })
  } catch {
    return false
  }
}

export const revokeOrigin = async (origin: string): Promise<void> => {
  try {
    await perms()?.remove({ origins: [origin] })
  } catch {
    /* already gone */
  }
}

export class FetchError extends Error {
  constructor(
    readonly kind: 'network' | 'status' | 'too-large' | 'timeout',
    message: string,
    readonly status?: number,
  ) {
    super(message)
  }
}

const tooLarge = () => new FetchError('too-large', 'The calendar is too large to load.')

/** Reads the body as text but gives up as soon as it passes `maxChars`, instead of downloading all of it first. */
const readCapped = async (res: Response, maxChars: number): Promise<string> => {
  const announced = Number(res.headers.get('content-length'))
  // Bytes are at least as many as characters, so a larger announced size can never fit.
  if (announced > maxChars * 4) throw tooLarge()
  if (!res.body) {
    const text = await res.text()
    if (text.length > maxChars) throw tooLarge()
    return text
  }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return text + decoder.decode()
    text += decoder.decode(value, { stream: true })
    if (text.length > maxChars) {
      void reader.cancel()
      throw tooLarge()
    }
  }
}

/** GET as text with a timeout and a size cap. No cookies are sent. */
export const fetchText = async (url: string, opts: { maxChars: number; timeoutMs?: number }): Promise<string> => {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 15_000)
  try {
    const res = await fetch(url, { credentials: 'omit', cache: 'no-store', signal: ctrl.signal })
    if (!res.ok) throw new FetchError('status', `The server answered ${res.status}.`, res.status)
    return await readCapped(res, opts.maxChars)
  } catch (e) {
    if (e instanceof FetchError) throw e
    throw ctrl.signal.aborted
      ? new FetchError('timeout', 'The server took too long to answer.')
      : new FetchError('network', 'Couldn’t reach the server.')
  } finally {
    clearTimeout(timer)
  }
}
