import { describe, expect, it } from 'vitest'
import { newLinkCode, verifyEntitlement } from './entitlementToken'

const enc = (o: unknown) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const b64 = (b: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

async function setup() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const pub = await crypto.subtle.exportKey('jwk', pair.publicKey)
  const sign = async (claims: Record<string, unknown>, alg = 'ES256') => {
    const head = `${enc({ alg, typ: 'JWT' })}.${enc(claims)}`
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, new TextEncoder().encode(head))
    return `${head}.${b64(sig)}`
  }
  return { pub, sign }
}

const now = Date.parse('2026-11-25T00:00:00Z')
const good = { plan: 'pro', sub: 'u1', did: 'd1', iss: 'stilltab', aud: 'stilltab-extension', exp: now / 1000 + 3600 }

describe('verifyEntitlement', () => {
  it('accepts a valid token', async () => {
    const { pub, sign } = await setup()
    expect(await verifyEntitlement(await sign(good), pub, now)).toMatchObject({ plan: 'pro', sub: 'u1' })
  })
  it('rejects expired, wrong audience, wrong key, tampered and unknown alg', async () => {
    const { pub, sign } = await setup()
    const other = await setup()
    expect(await verifyEntitlement(await sign({ ...good, exp: now / 1000 - 1 }), pub, now)).toBeNull()
    expect(await verifyEntitlement(await sign({ ...good, aud: 'x' }), pub, now)).toBeNull()
    expect(await verifyEntitlement(await sign(good), other.pub, now)).toBeNull()
    const t = await sign(good)
    const [h, , s] = t.split('.')
    expect(await verifyEntitlement(`${h}.${enc({ ...good, plan: 'pro', sub: 'u2' })}.${s}`, pub, now)).toBeNull()
    expect(await verifyEntitlement(await sign(good, 'none'), pub, now)).toBeNull()
    expect(await verifyEntitlement('garbage', pub, now)).toBeNull()
  })
})

describe('newLinkCode', () => {
  it('makes 43-character base64url codes', () => {
    const c = newLinkCode()
    expect(c).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(newLinkCode()).not.toBe(c)
  })
})
