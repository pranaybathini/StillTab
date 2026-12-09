import { defineBackground } from 'wxt/utils/define-background'
import { browser } from 'wxt/browser'
import { createWorkspace, focus, notificationCopy, notifyPrefsFromStored, WORKSPACE_LOCK } from '@stilltab/core'
import { FOCUS_ALARM } from '@/shared/platform/alarms'

const KEY = 'stilltab:workspace'

/**
 * The service worker owns the focus-end alarm. When it fires it completes the
 * session in the persisted workspace (idempotent: a no-op if the page already
 * did) and shows a notification. Runtime code must stay inside `main`.
 */
export default defineBackground(() => {
  const completeDue = async () => {
    // Same lock as the pages: read and write happen together, so a page's save cannot slip in between and be overwritten.
    const res = await navigator.locks.request(WORKSPACE_LOCK, async () => {
      const stored = (await browser.storage.local.get(KEY))[KEY]
      const done = focus.completeDueInStored(typeof stored === 'string' ? stored : null, createWorkspace(), Date.now())
      if (done) await browser.storage.local.set({ [KEY]: done.json })
      return done
    })
    if (!res) return
    // The user may have turned this kind of notification off; the session is recorded either way.
    const copy = notificationCopy(notifyPrefsFromStored(res.json), res.completedMode)
    if (!copy) return
    // The notifications permission is optional: without it the API does not exist.
    browser.notifications?.create(`stilltab:focus-done:${Date.now()}`, {
      type: 'basic',
      iconUrl: browser.runtime.getURL('/icon/128.png'),
      title: copy.title,
      message: copy.message,
    })
  }

  browser.alarms.onAlarm.addListener((a) => {
    if (a.name === FOCUS_ALARM) void completeDue()
  })
  // The browser may have been closed when the session ended: settle it on startup.
  browser.runtime.onStartup.addListener(() => void completeDue())
  // Listeners on an optional API can only be attached once it is granted: now, or when the user grants it later.
  const listenForNotificationClicks = () =>
    browser.notifications?.onClicked.addListener((id) => {
      browser.notifications.clear(id)
      void browser.tabs.create({})
    })
  listenForNotificationClicks()
  browser.permissions.onAdded.addListener((p) => p.permissions?.includes('notifications') && listenForNotificationClicks())
})
