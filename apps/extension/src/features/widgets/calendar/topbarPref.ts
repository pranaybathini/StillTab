import { useSyncExternalStore } from 'react'

/**
 * Whether the next event also shows as a small line in the top bar. A per-device display preference, kept
 * in localStorage (not in the workspace or backups). Unavailable storage just means "off".
 */
const KEY = 'stilltab:pref:calendar-topbar'
const EVENT = 'stilltab:calendar-topbar'

const read = (): boolean => {
  try {
    return window.localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export const setTopbarPref = (on: boolean): void => {
  try {
    if (on) window.localStorage.setItem(KEY, '1')
    else window.localStorage.removeItem(KEY)
  } catch {
    /* storage unavailable: the preference simply isn't kept */
  }
  window.dispatchEvent(new Event(EVENT))
}

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}

export const useTopbarPref = (): boolean => useSyncExternalStore(subscribe, read, () => false)
