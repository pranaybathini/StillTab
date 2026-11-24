/**
 * Stable serialisation and a short checksum for synced sections.
 * The checksum is a corruption / torn-write detector and a change token, not a security feature.
 */

const isPlain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const canon = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(canon)
    : isPlain(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, canon(v[k])]),
        )
      : v

/** JSON with object keys sorted, so equal values always give equal text (and equal checksums). */
export const stableStringify = (v: unknown): string => JSON.stringify(canon(v))

/** 53-bit cyrb53 hash as 14 hex digits. */
export const checksum = (s: string): string => {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 2654435761)
    h2 = Math.imul(h2 ^ c, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0')
}

export const sumOf = (v: unknown): string => checksum(stableStringify(v))
export { isPlain }
