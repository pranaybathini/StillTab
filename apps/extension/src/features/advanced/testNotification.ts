import { notificationCopy, type NotifyPrefs } from '@stilltab/core'
import { requestNotifications } from '@/shared/platform/notifications'

type Api = { create(id: string, opts: Record<string, unknown>): unknown }
type Chrome = { notifications?: Api; runtime?: { getURL(p: string): string } }
const chromeApi = () => (globalThis as { chrome?: Chrome }).chrome

export type TestOutcome = 'sent' | 'blocked' | 'unsupported'

/**
 * Shows the "focus finished" notification with the user's wording. Call straight from a click: it asks for
 * the optional permission if needed, and does nothing at all when the user says no.
 */
export const sendTestNotification = async (prefs: NotifyPrefs): Promise<TestOutcome> => {
  const asked = await requestNotifications(false)
  if (asked.outcome === 'unsupported') return 'unsupported'
  if (asked.outcome !== 'granted') return 'blocked'
  const c = chromeApi()
  const copy = notificationCopy({ ...prefs, focusDone: true }, 'focus')
  if (!c?.notifications || !c.runtime || !copy) return 'unsupported'
  c.notifications.create(`stilltab:test:${Date.now()}`, {
    type: 'basic',
    iconUrl: c.runtime.getURL('/icon/128.png'),
    title: copy.title,
    message: copy.message,
  })
  return 'sent'
}
