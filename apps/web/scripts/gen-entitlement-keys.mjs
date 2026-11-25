/* global crypto, console */
// Prints a new ES256 key pair as JWK strings for ENTITLEMENT_PRIVATE_JWK and ENTITLEMENT_PUBLIC_JWK.
import { exportJWK, generateKeyPair } from 'jose'

const { privateKey, publicKey } = await generateKeyPair('ES256', { extractable: true })
const kid = crypto.randomUUID().slice(0, 8)
console.log(`ENTITLEMENT_PRIVATE_JWK='${JSON.stringify({ ...(await exportJWK(privateKey)), kid, alg: 'ES256' })}'`)
console.log(`ENTITLEMENT_PUBLIC_JWK='${JSON.stringify({ ...(await exportJWK(publicKey)), kid, alg: 'ES256' })}'`)
