import { ensureNotifications, type NotificationRequest, type PermissionsApi } from '@stilltab/core'

const permissionsApi = (): PermissionsApi | undefined => (globalThis as { chrome?: { permissions?: PermissionsApi } }).chrome?.permissions

/** Asks for the optional notifications permission if needed. Call directly from a click handler. */
export const requestNotifications = (alreadyAsked: boolean): Promise<NotificationRequest> =>
  ensureNotifications(permissionsApi(), alreadyAsked)
