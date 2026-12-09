/**
 * Saving a workspace when another tab (or the service worker) has saved since this page last looked.
 * Writing the whole value would silently drop their change, so the two are merged first.
 */

/** The Web Lock every writer of the stored workspace takes, so read, merge and write happen one at a time. */
export const WORKSPACE_LOCK = 'stilltab:workspace'

type Json = Record<string, unknown>
type Envelope = { state: Json; version?: unknown } & Json
type Item = { id: string } & Json

const parse = (raw: string | null): Envelope | null => {
  if (raw === null) return null
  try {
    const v: unknown = JSON.parse(raw)
    return v && typeof v === 'object' && !Array.isArray(v) && (v as Json).state && typeof (v as Json).state === 'object'
      ? (v as Envelope)
      : null
  } catch {
    return null
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const isItems = (v: unknown): v is Item[] =>
  Array.isArray(v) && v.every((x) => x && typeof x === 'object' && typeof (x as Json).id === 'string')

/** Lists of things with an `id` (tasks, shortcuts): keep their additions, our additions, deletions and edits. */
const mergeById = (base: Item[], ours: Item[], theirs: Item[]): Item[] => {
  const b = new Map(base.map((x) => [x.id, x]))
  const o = new Map(ours.map((x) => [x.id, x]))
  const t = new Set(theirs.map((x) => x.id))
  const kept = theirs
    .filter((x) => !(b.has(x.id) && !o.has(x.id))) // we deleted it
    .map((x) => (o.has(x.id) && b.has(x.id) && !same(o.get(x.id), b.get(x.id)) ? o.get(x.id)! : x)) // we edited it
  return [...kept, ...ours.filter((x) => !b.has(x.id) && !t.has(x.id))] // we added it
}

const isObject = (v: unknown): v is Json => !!v && typeof v === 'object' && !Array.isArray(v)

/**
 * One value, three versions. Untouched by us takes theirs, untouched by them takes ours; lists of things with an `id` merge
 * by id; plain objects merge field by field; anything else changed on both sides keeps ours.
 */
const mergeValue = (base: unknown, ours: unknown, theirs: unknown): unknown => {
  if (same(ours, base)) return theirs
  if (same(theirs, base) || same(ours, theirs)) return ours
  if (isItems(ours) && isItems(theirs) && (base === undefined || isItems(base))) return mergeById(base ?? [], ours, theirs)
  if (isObject(ours) && isObject(theirs) && (base === undefined || isObject(base))) {
    const out: Json = {}
    for (const key of new Set([...Object.keys(ours), ...Object.keys(theirs)])) {
      const v = mergeValue(base?.[key], ours[key], theirs[key])
      if (v !== undefined) out[key] = v
    }
    return out
  }
  return ours
}

/**
 * `base` is the value this page last read or wrote, `ours` what it now wants to save, `theirs` what is stored now.
 * The three are merged field by field (see `mergeValue`). If they cannot be compared (no base, damaged, different
 * versions) `fallback` is returned (ours by default).
 */
export const mergeStoredWorkspace = (base: string | null, ours: string, theirs: string, fallback: string = ours): string => {
  const b = parse(base)
  const o = parse(ours)
  const t = parse(theirs)
  if (!b || !o || !t || !same(b.version, o.version) || !same(o.version, t.version)) return fallback
  return JSON.stringify({ ...o, state: mergeValue(b.state, o.state, t.state) })
}

/**
 * A build that is older than the one that wrote the stored data must not stamp it with its own, lower schema version:
 * a later upgrade would run migrations on data that already has them. The data itself is kept; only the stamp is.
 */
export const keepHigherVersion = (previous: string | null, next: string): string => {
  const p = parse(previous)
  const n = parse(next)
  if (!p || !n || typeof p.version !== 'number' || typeof n.version !== 'number' || p.version <= n.version) return next
  return JSON.stringify({ ...n, version: p.version })
}
