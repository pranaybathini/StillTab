import { emptyStash, sanitiseStash, type StashState } from '@stilltab/core'
import { keyValueArea } from './storage'

/**
 * Tab stash sessions: user data (so exported in backups) that can be large, so it has its own key instead of
 * living in the workspace blob that is copied into every snapshot. Device-local; nothing here is ever synced.
 */
export const STASH_KEY = 'stilltab:stash'

/** Reads and sanitises; unreadable data gives an empty stash rather than an error. */
export const loadStash = async (): Promise<StashState> => {
  try {
    const raw = await keyValueArea.get(STASH_KEY)
    return raw ? sanitiseStash(JSON.parse(raw)) : emptyStash()
  } catch {
    return emptyStash()
  }
}

/** False if the write failed (for example the storage quota is full). */
export const saveStash = (state: StashState): Promise<boolean> => keyValueArea.set(STASH_KEY, JSON.stringify(state))
