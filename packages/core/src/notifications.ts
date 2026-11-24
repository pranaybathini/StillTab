/**
 * Notifications are an optional permission, requested the first time the user
 * starts a timer (the moment the value is obvious), never at install.
 * This module holds the decision only; the browser call is injected so the
 * rules are testable and `core` stays free of browser APIs.
 */

export type PermissionsApi = {
  contains(query: { permissions: string[] }): Promise<boolean>
  request(query: { permissions: string[] }): Promise<boolean>
}

export type NotificationOutcome =
  | 'unsupported' // no permissions API (plain web build)
  | 'granted' // already allowed, or the user just allowed it
  | 'declined' // the user said no just now
  | 'skipped' // asked before and declined; do not nag
  | 'unavailable' // the request could not be made (for example, not from a click)

export type NotificationRequest = { outcome: NotificationOutcome; asked: boolean }

const PERMISSION = { permissions: ['notifications'] }

/**
 * `alreadyAsked` is whether the user has been prompted before. Must be called
 * directly from a click: browsers reject permission requests without a user gesture.
 */
export const ensureNotifications = async (api: PermissionsApi | undefined, alreadyAsked: boolean): Promise<NotificationRequest> => {
  if (!api) return { outcome: 'unsupported', asked: alreadyAsked }
  try {
    if (await api.contains(PERMISSION)) return { outcome: 'granted', asked: alreadyAsked }
    if (alreadyAsked) return { outcome: 'skipped', asked: true }
    const granted = await api.request(PERMISSION)
    return { outcome: granted ? 'granted' : 'declined', asked: true }
  } catch {
    return { outcome: 'unavailable', asked: alreadyAsked }
  }
}
