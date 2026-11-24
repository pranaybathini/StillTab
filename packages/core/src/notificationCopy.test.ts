import { describe, expect, it } from 'vitest'
import { cleanNotifyMessage, DEFAULT_NOTIFY_PREFS, MAX_NOTIFY_MESSAGE, notificationCopy } from './notificationCopy'
import { createWorkspace, notifyPrefsFromStored } from './workspace'

describe('notificationCopy', () => {
  it('uses the default wording when no message is set', () => {
    expect(notificationCopy(DEFAULT_NOTIFY_PREFS, 'focus')).toEqual({
      title: 'Focus session complete',
      message: 'Nice work. Take a breather.',
    })
    expect(notificationCopy(DEFAULT_NOTIFY_PREFS, 'short')?.title).toBe('Break over')
    expect(notificationCopy(DEFAULT_NOTIFY_PREFS, 'long')?.title).toBe('Break over')
  })
  it('uses the custom message for its own kind only', () => {
    const p = { ...DEFAULT_NOTIFY_PREFS, focusMessage: 'Stand up!', breakMessage: 'Back to it' }
    expect(notificationCopy(p, 'focus')?.message).toBe('Stand up!')
    expect(notificationCopy(p, 'short')?.message).toBe('Back to it')
  })
  it('returns null for a disabled kind and still serves the other', () => {
    const p = { ...DEFAULT_NOTIFY_PREFS, focusDone: false }
    expect(notificationCopy(p, 'focus')).toBeNull()
    expect(notificationCopy(p, 'long')).not.toBeNull()
    expect(notificationCopy({ ...DEFAULT_NOTIFY_PREFS, breakDone: false }, 'short')).toBeNull()
  })
  it('cleans messages: plain text, collapsed, capped', () => {
    expect(cleanNotifyMessage('  a\n\tb\u0007  c ')).toBe('a b c')
    expect(cleanNotifyMessage('x'.repeat(200))).toHaveLength(MAX_NOTIFY_MESSAGE)
    expect(notificationCopy({ ...DEFAULT_NOTIFY_PREFS, focusMessage: '   ' }, 'focus')?.message).toBe('Nice work. Take a breather.')
  })
})

describe('notifyPrefsFromStored', () => {
  const store = (state: unknown) => JSON.stringify({ state, version: 3 })
  it('reads saved preferences', () => {
    const state = { ...createWorkspace(), notifyPrefs: { focusDone: false, breakDone: true, focusMessage: 'hi', breakMessage: '' } }
    expect(notifyPrefsFromStored(store(state)).focusDone).toBe(false)
    expect(notifyPrefsFromStored(store(state)).focusMessage).toBe('hi')
  })
  it('falls back to defaults for old, broken or missing data', () => {
    const { notifyPrefs: _n, ...old } = createWorkspace()
    expect(notifyPrefsFromStored(store(old))).toEqual(DEFAULT_NOTIFY_PREFS)
    expect(notifyPrefsFromStored('nope')).toEqual(DEFAULT_NOTIFY_PREFS)
    expect(notifyPrefsFromStored(null)).toEqual(DEFAULT_NOTIFY_PREFS)
    expect(notifyPrefsFromStored(store({ notifyPrefs: { focusDone: 'x', focusMessage: 5 } }))).toEqual(DEFAULT_NOTIFY_PREFS)
  })
})
