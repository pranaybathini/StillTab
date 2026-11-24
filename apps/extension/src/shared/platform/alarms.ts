/**
 * Focus-session alarm. The service worker owns the alarm firing (see
 * entrypoints/background.ts); the page only keeps it in sync with the timer.
 * Everything degrades to a no-op where `chrome.alarms` does not exist (web build).
 */
export const FOCUS_ALARM = 'stilltab:focus-end'

type ChromeAlarms = {
  create(name: string, info: { when: number }): Promise<void> | void
  clear(name: string): Promise<boolean> | void
}
const alarms = (): ChromeAlarms | undefined => (globalThis as { chrome?: { alarms?: ChromeAlarms } }).chrome?.alarms

/** Schedule the alarm for `endsAt`, or clear it when there is no running session. */
export const syncFocusAlarm = (endsAt: number | undefined): void => {
  const a = alarms()
  if (!a) return
  try {
    if (endsAt === undefined) void a.clear(FOCUS_ALARM)
    else void a.create(FOCUS_ALARM, { when: Math.max(endsAt, Date.now() + 1000) })
  } catch {
    /* alarms unavailable: the page still completes the session itself */
  }
}
