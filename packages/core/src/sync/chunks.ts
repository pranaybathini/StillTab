import { WORKSPACE_VERSION } from '../workspace'
import { checksum, isPlain, stableStringify } from './hash'
import { isSectionId, SECTION_IDS, type SectionId } from './sections'

/**
 * Wire format in `chrome.storage.sync`. One manifest item (`st1.m`) lists the sections and, for each, the chunk count,
 * size, checksum, time of last change and which device wrote it. A section's JSON text is cut into chunks stored as
 * `st1.<section>.<n>` string items, each safely under the 8 KB item limit. A reader only trusts a section whose
 * reassembled text matches the manifest checksum, which also catches reading half of an update.
 */

export const SYNC_FORMAT = 1
export const KEY_PREFIX = 'st1.'
export const MANIFEST_KEY = 'st1.m'
export const chunkKey = (id: SectionId, i: number): string => `${KEY_PREFIX}${id}.${i}`

export const LIMITS = {
  /** Chrome: bytes per item (key plus JSON of the value). */
  item: 8192,
  /** Chrome: bytes in all of storage.sync. */
  total: 102_400,
  items: 512,
  /** What we use at most, leaving room for the old and new copy of a changed section during a write. */
  budget: 76_000,
  /** JSON-escaped bytes of one chunk's value. */
  chunk: 7_000,
  maxChunks: 12,
  manifestReserve: 1_600,
  maxDeviceId: 64,
}

export type SectionMeta = { at: number; dev: string; sum: string; n: number; b: number }
export type Manifest = { v: number; ws: number; dev: string; at: number; sections: Partial<Record<SectionId, SectionMeta>> }

const encoder = new TextEncoder()
export const utf8Bytes = (s: string): number => encoder.encode(s).length
/** Bytes Chrome counts for one string item. */
export const itemBytes = (key: string, value: string): number => utf8Bytes(key) + utf8Bytes(JSON.stringify(value))

/** Cost of one code point once JSON-escaped inside a string (quotes excluded). */
const cost = (cp: string): number => {
  const c = cp.codePointAt(0) as number
  if (c >= 0x20 && c < 0x80 && cp !== '"' && cp !== '\\') return 1
  return utf8Bytes(JSON.stringify(cp)) - 2
}

/** Cuts `s` into pieces whose JSON-escaped size is at most `max` bytes each, never splitting a character. */
export const splitText = (s: string, max: number): string[] => {
  const out: string[] = []
  let cur = ''
  let used = 0
  for (const cp of s) {
    const c = cost(cp)
    if (used + c > max) {
      out.push(cur)
      cur = ''
      used = 0
    }
    cur += cp
    used += c
  }
  if (cur || out.length === 0) out.push(cur)
  return out
}

export type EncodedSection = { sum: string; chunks: string[]; bytes: number }

export const encodeSection = (id: SectionId, value: unknown): EncodedSection => {
  const text = stableStringify(value)
  const chunks = splitText(text, LIMITS.chunk)
  return { sum: checksum(text), chunks, bytes: chunks.reduce((n, c, i) => n + itemBytes(chunkKey(id, i), c), 0) }
}

// ---- reading -------------------------------------------------------------------------------------------------------

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const posInt = (v: unknown, min: number, max: number): v is number => finite(v) && Number.isInteger(v) && v >= min && v <= max

const parseMeta = (raw: unknown): SectionMeta | undefined => {
  if (!isPlain(raw)) return undefined
  const { at, dev, sum, n, b } = raw
  if (!finite(at) || at < 0 || typeof dev !== 'string' || dev.length === 0 || dev.length > LIMITS.maxDeviceId) return undefined
  if (typeof sum !== 'string' || !/^[0-9a-f]{1,16}$/.test(sum)) return undefined
  if (!posInt(n, 1, LIMITS.maxChunks) || !posInt(b, 0, LIMITS.total)) return undefined
  return { at, dev, sum, n, b }
}

export type ManifestParse = { ok: true; manifest: Manifest } | { ok: false; reason: 'unreadable' | 'newer-format' | 'newer-app' }

export const parseManifest = (raw: unknown): ManifestParse => {
  if (!isPlain(raw) || !posInt(raw.v, 1, Number.MAX_SAFE_INTEGER)) return { ok: false, reason: 'unreadable' }
  if (raw.v > SYNC_FORMAT) return { ok: false, reason: 'newer-format' }
  if (!posInt(raw.ws, 1, Number.MAX_SAFE_INTEGER)) return { ok: false, reason: 'unreadable' }
  if (raw.ws > WORKSPACE_VERSION) return { ok: false, reason: 'newer-app' }
  if (typeof raw.dev !== 'string' || raw.dev.length > LIMITS.maxDeviceId || !finite(raw.at) || !isPlain(raw.sections)) {
    return { ok: false, reason: 'unreadable' }
  }
  const sections: Manifest['sections'] = {}
  for (const id of Object.keys(raw.sections)) {
    if (!isSectionId(id)) continue
    const meta = parseMeta(raw.sections[id])
    if (meta) sections[id] = meta
  }
  return { ok: true, manifest: { v: raw.v, ws: raw.ws, dev: raw.dev, at: raw.at, sections } }
}

export type RemoteView = {
  status: 'empty' | 'ok' | 'unreadable' | 'newer-format' | 'newer-app'
  manifest?: Manifest
  /** Verified, parsed section values. */
  values: Partial<Record<SectionId, unknown>>
  /** Sections whose chunks did not match the manifest (an update in flight): try again shortly. */
  torn: SectionId[]
  /** Sections that matched but could not be parsed. */
  unreadable: SectionId[]
}

const MAX_SECTION_TEXT = LIMITS.maxChunks * LIMITS.chunk * 2

/** Reads everything under our prefix out of a full `storage.sync` dump. Never throws, whatever the dump holds. */
export const readRemote = (items: Record<string, unknown>): RemoteView => {
  const view: RemoteView = { status: 'empty', values: {}, torn: [], unreadable: [] }
  if (!Object.hasOwn(items, MANIFEST_KEY)) return view
  const parsed = parseManifest(items[MANIFEST_KEY])
  if (!parsed.ok) return { ...view, status: parsed.reason }
  view.status = 'ok'
  view.manifest = parsed.manifest
  for (const id of SECTION_IDS) {
    const meta = parsed.manifest.sections[id]
    if (!meta) continue
    const parts: string[] = []
    for (let i = 0; i < meta.n; i++) {
      const part = Object.hasOwn(items, chunkKey(id, i)) ? items[chunkKey(id, i)] : undefined
      if (typeof part !== 'string') break
      parts.push(part)
    }
    const joined = parts.join('')
    if (parts.length !== meta.n || joined.length > MAX_SECTION_TEXT || checksum(joined) !== meta.sum) {
      view.torn.push(id)
      continue
    }
    try {
      const value: unknown = JSON.parse(joined)
      if (isPlain(value)) view.values[id] = value
      else view.unreadable.push(id)
    } catch {
      view.unreadable.push(id)
    }
  }
  return view
}

// ---- writing -------------------------------------------------------------------------------------------------------

export type PushItem = { id: SectionId; value: unknown; at: number }
export type SkippedSection = { id: SectionId; bytes: number; reason: 'quota' | 'too-big' }
export type WriteBatch = {
  set: Record<string, unknown>
  remove: string[]
  manifest: Manifest
  written: SectionId[]
  /** Did not fit: not stored remotely (a stale remote copy is removed so no device keeps an old one). */
  skipped: SkippedSection[]
  /** Total bytes of everything we keep in sync after this write. */
  usedBytes: number
}

/**
 * Builds one atomic `set` (new chunks + manifest) and the list of stale keys to remove afterwards.
 * Sections are admitted in priority order until the budget is used; the rest are reported in `skipped`.
 */
export const buildWrite = (
  existing: Manifest | undefined,
  existingKeys: string[],
  pushes: PushItem[],
  device: string,
  now: number,
): WriteBatch => {
  const sections: Manifest['sections'] = { ...existing?.sections }
  const pushed = new Set(pushes.map((p) => p.id))
  let used = LIMITS.manifestReserve + SECTION_IDS.reduce((n, id) => n + (pushed.has(id) ? 0 : (sections[id]?.b ?? 0)), 0)
  let items = 1 + SECTION_IDS.reduce((n, id) => n + (pushed.has(id) ? 0 : (sections[id]?.n ?? 0)), 0)
  const set: Record<string, unknown> = {}
  const written: SectionId[] = []
  const skipped: SkippedSection[] = []
  for (const id of SECTION_IDS) {
    const p = pushes.find((x) => x.id === id)
    if (!p) continue
    const enc = encodeSection(id, p.value)
    const reason =
      enc.chunks.length > LIMITS.maxChunks
        ? 'too-big'
        : used + enc.bytes > LIMITS.budget || items + enc.chunks.length > LIMITS.items
          ? 'quota'
          : undefined
    if (reason) {
      delete sections[id]
      skipped.push({ id, bytes: enc.bytes, reason })
      continue
    }
    used += enc.bytes
    items += enc.chunks.length
    enc.chunks.forEach((c, i) => (set[chunkKey(id, i)] = c))
    sections[id] = { at: p.at, dev: device, sum: enc.sum, n: enc.chunks.length, b: enc.bytes }
    written.push(id)
  }
  const manifest: Manifest = { v: SYNC_FORMAT, ws: WORKSPACE_VERSION, dev: device, at: now, sections }
  set[MANIFEST_KEY] = manifest
  const keep = new Set<string>()
  for (const id of SECTION_IDS) for (let i = 0; i < (sections[id]?.n ?? 0); i++) keep.add(chunkKey(id, i))
  const remove = existingKeys.filter((k) => k.startsWith(KEY_PREFIX) && k !== MANIFEST_KEY && !keep.has(k))
  return { set, remove, manifest, written, skipped, usedBytes: used }
}
