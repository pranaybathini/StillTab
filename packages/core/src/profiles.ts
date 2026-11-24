import { sanitizeWorkspace } from './schema'
import { createWorkspace, migrate, WORKSPACE_VERSION } from './workspace'
import type { Workspace } from './types'

/**
 * Profiles (Work / Personal / Study): each has a whole workspace. The live
 * workspace always sits under its own key and is the ACTIVE profile's data, so
 * nothing else in the app knows profiles exist. The other profiles' workspaces
 * are parked under `profileKey(id)` in the same persisted format.
 */

export const PROFILES_KEY = 'stilltab:profiles'
export const profileKey = (id: string): string => `stilltab:profile:${id}`
export const MAX_PROFILES = 8
export const MAX_PROFILE_NAME = 24

export type Profile = { id: string; name: string; createdAt: number }
export type ProfileIndex = { activeId: string; profiles: Profile[] }

export type ProfileError = 'name' | 'limit' | 'missing' | 'last' | 'active' | 'write'
export type ProfileResult = { ok: true; index: ProfileIndex } | { ok: false; error: ProfileError }

const fail = (error: ProfileError): ProfileResult => ({ ok: false, error })

/** Trimmed name, or null if empty or longer than the limit. */
export const cleanProfileName = (name: unknown): string | null => {
  if (typeof name !== 'string') return null
  const t = name.trim()
  return t.length >= 1 && t.length <= MAX_PROFILE_NAME ? t : null
}

export const defaultProfileIndex = (id: string, now: number): ProfileIndex => ({
  activeId: id,
  profiles: [{ id, name: 'Main', createdAt: now }],
})

/**
 * Reads a stored index defensively: drops malformed or duplicate entries, trims
 * names, caps the count, and points `activeId` at a real profile. Never throws;
 * an unusable value gives a single default profile (`newId` supplies its id).
 */
export const repairProfileIndex = (raw: unknown, now: number, newId: () => string): ProfileIndex => {
  let value: unknown = raw
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw)
    } catch {
      value = null
    }
  }
  const obj = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
  const seen = new Set<string>()
  const profiles: Profile[] = []
  for (const p of Array.isArray(obj.profiles) ? obj.profiles : []) {
    if (profiles.length >= MAX_PROFILES) break
    const q = (p ?? {}) as Record<string, unknown>
    if (typeof q.id !== 'string' || !q.id || seen.has(q.id)) continue
    seen.add(q.id)
    const name =
      cleanProfileName(typeof q.name === 'string' ? q.name.slice(0, MAX_PROFILE_NAME) : q.name) ?? `Profile ${profiles.length + 1}`
    profiles.push({ id: q.id, name, createdAt: typeof q.createdAt === 'number' && Number.isFinite(q.createdAt) ? q.createdAt : now })
  }
  if (profiles.length === 0) return defaultProfileIndex(newId(), now)
  const activeId = typeof obj.activeId === 'string' && seen.has(obj.activeId) ? obj.activeId : profiles[0].id
  return { activeId, profiles }
}

export const activeProfile = (index: ProfileIndex): Profile => index.profiles.find((p) => p.id === index.activeId) ?? index.profiles[0]

/** Adds a profile (does not switch to it). `id` must be unused. */
export const addProfile = (index: ProfileIndex, name: string, id: string, now: number): ProfileResult => {
  const n = cleanProfileName(name)
  if (!n) return fail('name')
  if (index.profiles.length >= MAX_PROFILES) return fail('limit')
  if (index.profiles.some((p) => p.id === id)) return fail('write')
  return { ok: true, index: { ...index, profiles: [...index.profiles, { id, name: n, createdAt: now }] } }
}

export const renameProfile = (index: ProfileIndex, id: string, name: string): ProfileResult => {
  const n = cleanProfileName(name)
  if (!n) return fail('name')
  if (!index.profiles.some((p) => p.id === id)) return fail('missing')
  return { ok: true, index: { ...index, profiles: index.profiles.map((p) => (p.id === id ? { ...p, name: n } : p)) } }
}

/** The last profile and the active one cannot be deleted (switch away first). */
export const removeProfile = (index: ProfileIndex, id: string): ProfileResult => {
  if (!index.profiles.some((p) => p.id === id)) return fail('missing')
  if (index.profiles.length <= 1) return fail('last')
  if (index.activeId === id) return fail('active')
  return { ok: true, index: { ...index, profiles: index.profiles.filter((p) => p.id !== id) } }
}

/** The persisted form of a workspace (same envelope the live store writes). */
export const serializeWorkspace = (w: Workspace): string => JSON.stringify({ state: w, version: WORKSPACE_VERSION })

/** A parked workspace, through the same migration and lenient validation as the live one; defaults if missing or unreadable. */
export const parseWorkspaceBlob = (raw: string | null, now: number): Workspace => {
  const defaults = createWorkspace(now)
  if (!raw) return defaults
  try {
    const p = JSON.parse(raw) as { state?: unknown; version?: unknown }
    if (typeof p.state !== 'object' || p.state === null) return defaults
    const version = typeof p.version === 'number' ? p.version : WORKSPACE_VERSION
    return sanitizeWorkspace(migrate(p.state, version), defaults)
  } catch {
    return defaults
  }
}

export type ProfileIO = {
  read(key: string): Promise<string | null>
  /** False if the write failed (for example the quota is full). */
  write(key: string, value: string): Promise<boolean>
}

/**
 * Switches the active profile. Order matters so a crash never loses data:
 * 1. park the outgoing workspace under its own key (abort if that fails),
 * 2. read the target's,
 * 3. hand it to `apply` (replaces the live workspace),
 * 4. record the new active id.
 * A crash after 1 leaves everything as it was; after 3 the old data is parked and still safe.
 */
export const switchProfile = async (
  io: ProfileIO,
  index: ProfileIndex,
  targetId: string,
  live: Workspace,
  apply: (w: Workspace) => void,
  now: number,
): Promise<ProfileResult> => {
  if (!index.profiles.some((p) => p.id === targetId)) return fail('missing')
  if (targetId === index.activeId) return { ok: true, index }
  if (!(await io.write(profileKey(index.activeId), serializeWorkspace(live)))) return fail('write')
  const next = parseWorkspaceBlob(await io.read(profileKey(targetId)), now)
  apply(next)
  const updated = { ...index, activeId: targetId }
  if (!(await io.write(PROFILES_KEY, JSON.stringify(updated)))) return fail('write')
  return { ok: true, index: updated }
}

/**
 * Reset: every profile goes and one fresh "Main" remains. The parked blobs of all
 * current profiles (the active one's copy included, it can be stale) are to be removed.
 */
export const planFullReset = (index: ProfileIndex, now: number): { index: ProfileIndex; removeKeys: string[] } => ({
  index: defaultProfileIndex('main', now),
  removeKeys: index.profiles.map((p) => profileKey(p.id)),
})

/**
 * Restoring a snapshot that carries profiles: the index it recorded, the parked
 * workspaces to write back (never the active one, the live workspace is that),
 * and the blobs of profiles that exist now but not then.
 */
export const planProfileRestore = (
  current: ProfileIndex | undefined,
  saved: { index: string; blobs: Record<string, string> },
  now: number,
): { index: ProfileIndex; writes: Array<[string, string]>; removeKeys: string[] } => {
  const index = repairProfileIndex(saved.index, now, () => 'main')
  const keep = new Set(index.profiles.map((p) => p.id))
  const writes = index.profiles
    .filter((p) => p.id !== index.activeId && typeof saved.blobs[p.id] === 'string')
    .map((p): [string, string] => [profileKey(p.id), saved.blobs[p.id]])
  const removeKeys = (current?.profiles ?? []).filter((p) => !keep.has(p.id)).map((p) => profileKey(p.id))
  return { index, writes, removeKeys }
}
