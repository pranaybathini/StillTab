import { normaliseUrl } from '../url'
import type { Shortcut } from '../types'

/**
 * Shortcuts are merged per tile, not as one blob, so adding a tile on one
 * device and deleting another on a second device both survive. A delete is
 * remembered as a tombstone so the tile is not resurrected by a device that
 * still has it. Tombstones expire, so the list stays small.
 */

export type Tombstone = { id: string; at: number }
export type ShortcutsValue = { items: Shortcut[]; gone: Tombstone[] }

export const MAX_SYNC_SHORTCUTS = 60
export const MAX_TOMBSTONES = 100
export const TOMBSTONE_TTL_MS = 30 * 86_400_000

const urlKey = (url: string): string => (normaliseUrl(url) ?? url).toLowerCase().replace(/\/+$/, '')

const pruneGone = (gone: Tombstone[], now: number): Tombstone[] => {
  const latest = new Map<string, number>()
  for (const g of gone) latest.set(g.id, Math.max(latest.get(g.id) ?? 0, g.at))
  return [...latest]
    .map(([id, at]) => ({ id, at }))
    .filter((g) => now - g.at < TOMBSTONE_TTL_MS)
    .sort((a, b) => b.at - a.at)
    .slice(0, MAX_TOMBSTONES)
}

/**
 * Notes ids that disappeared since `known` (the ids seen last time) as tombstones, and forgets
 * tombstones for ids that are back (an undone delete). Returns the new known ids as well.
 */
export const trackDeletions = (
  known: string[],
  current: Shortcut[],
  gone: Tombstone[],
  now: number,
): { gone: Tombstone[]; known: string[] } => {
  const ids = new Set(current.map((s) => s.id))
  const removed = known.filter((id) => !ids.has(id)).map((id) => ({ id, at: now }))
  return { gone: pruneGone([...gone.filter((g) => !ids.has(g.id)), ...removed], now), known: [...ids] }
}

/**
 * `winner` decides order and content of tiles both sides have. A delete on either side removes the tile (a device that
 * never saw the delete would otherwise bring it back); tiles that only the other side has are kept.
 * Undoing a delete clears its tombstone on that device (see `trackDeletions`), so it is not lost to this rule.
 */
export const mergeShortcuts = (winner: ShortcutsValue, loser: ShortcutsValue, now: number): ShortcutsValue => {
  const gone = [...winner.gone, ...loser.gone]
  const deleted = new Set(gone.map((g) => g.id))
  const ids = new Set<string>()
  const urls = new Set<string>()
  const items: Shortcut[] = []
  for (const s of [...winner.items, ...loser.items]) {
    if (deleted.has(s.id) || ids.has(s.id) || urls.has(urlKey(s.url))) continue
    ids.add(s.id)
    urls.add(urlKey(s.url))
    items.push(s)
  }
  return { items: items.slice(0, MAX_SYNC_SHORTCUTS), gone: pruneGone(gone, now) }
}
