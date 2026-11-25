/**
 * Checks the signed plan statement the website issues (an ES256 JWT) with the public key built into the extension.
 * Uses WebCrypto only, so the extension needs no extra library. Returns null for anything that is not a valid,
 * current token for this audience: a forged, expired or garbled token simply means "free".
 */
export type Entitlement = { plan: 'free' | 'pro'; sub: string; did: string; exp: number }

const b64url = (s: string) => {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)
  const bin = atob(pad)
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}
const json = (s: string): unknown => JSON.parse(new TextDecoder().decode(b64url(s)))

export async function verifyEntitlement(token: string, publicJwk: JsonWebKey, now = Date.now()): Promise<Entitlement | null> {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const [h, p, s] = parts as [string, string, string]
    const header = json(h) as { alg?: string }
    if (header.alg !== 'ES256') return null
    const key = await crypto.subtle.importKey(
      'jwk',
      { kty: publicJwk.kty, crv: publicJwk.crv, x: publicJwk.x, y: publicJwk.y },
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify'],
    )
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, b64url(s), new TextEncoder().encode(`${h}.${p}`))
    if (!ok) return null
    const c = json(p) as { plan?: unknown; sub?: unknown; did?: unknown; exp?: unknown; iss?: unknown; aud?: unknown }
    if (c.iss !== 'stilltab' || c.aud !== 'stilltab-extension') return null
    if (typeof c.exp !== 'number' || c.exp * 1000 <= now) return null
    if ((c.plan !== 'free' && c.plan !== 'pro') || typeof c.sub !== 'string' || typeof c.did !== 'string') return null
    return { plan: c.plan, sub: c.sub, did: c.did, exp: c.exp }
  } catch {
    return null
  }
}

/** A link code: 32 random bytes, base64url (43 characters). */
export const newLinkCode = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

/** A short check code for a link code, shown in the extension and on the approval page so they can be matched. */
export const linkCheck = (code: string): string => code.slice(0, 6).toUpperCase().replace(/[-_]/g, 'X')
