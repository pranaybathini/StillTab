import type { FocusMode, NotifyPrefs } from './types'

/** Longest custom message, in characters. */
export const MAX_NOTIFY_MESSAGE = 80

export const DEFAULT_NOTIFY_PREFS: NotifyPrefs = { focusDone: true, breakDone: true, focusMessage: '', breakMessage: '' }

// Built from code points so the pattern holds no literal control characters.
const CONTROL = new RegExp(`[${String.fromCharCode(0)}-${String.fromCharCode(31)}${String.fromCharCode(127)}]+`, 'g')
/** Plain text only: control characters removed, whitespace collapsed, capped. Empty means "use the default wording". */
export const cleanNotifyMessage = (text: string): string =>
  text.replace(CONTROL, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_NOTIFY_MESSAGE)

export type NotificationCopy = { title: string; message: string }

/**
 * What to show when a session ends, or null when the user turned that kind off.
 * `completedMode` is the mode that just finished; both break modes count as a break.
 */
export const notificationCopy = (prefs: NotifyPrefs, completedMode: FocusMode): NotificationCopy | null => {
  const focus = completedMode === 'focus'
  if (!(focus ? prefs.focusDone : prefs.breakDone)) return null
  const custom = cleanNotifyMessage(focus ? prefs.focusMessage : prefs.breakMessage)
  return focus
    ? { title: 'Focus session complete', message: custom || 'Nice work. Take a breather.' }
    : { title: 'Break over', message: custom || 'Ready for the next focus session?' }
}
