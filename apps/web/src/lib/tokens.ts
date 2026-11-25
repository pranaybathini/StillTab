import 'server-only'
import { importJWK, SignJWT, type JWK } from 'jose'
import { env } from './env'

/** 32 random bytes as base64url: device tokens. Only their SHA-256 is stored. */
export const randomToken = () => Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url')

export const sha256 = async (text: string) =>
  Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))).toString('hex')

/** Days an entitlement token stays valid offline before the extension must refresh it. */
export const ENTITLEMENT_DAYS = 7

/** A short-lived, signed statement of the plan, which the extension checks with the public key it ships with. */
export async function signEntitlement(claims: { sub: string; plan: 'free' | 'pro'; did: string }) {
  if (!env.entitlementPrivate) throw new Error('ENTITLEMENT_PRIVATE_JWK is not set')
  const jwk = JSON.parse(env.entitlementPrivate) as JWK
  const key = await importJWK(jwk, 'ES256')
  return new SignJWT({ plan: claims.plan, did: claims.did })
    .setProtectedHeader({ alg: 'ES256', kid: jwk.kid })
    .setSubject(claims.sub)
    .setIssuer('stilltab')
    .setAudience('stilltab-extension')
    .setIssuedAt()
    .setExpirationTime(`${ENTITLEMENT_DAYS}d`)
    .sign(key)
}
