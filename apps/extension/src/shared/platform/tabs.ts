import type { RawTab } from '@stilltab/core'

/**
 * Open tabs, behind one seam so Edge/Firefox (and the plain web build) only change this file.
 *
 * Why the optional `tabs` permission: without it `chrome.tabs.query` returns tabs with no url or title, and the
 * only other way to read them (host permissions for every site) warns far more. `tabs.create`, `tabs.remove`,
 * `tabs.discard` and `windows.create` need no permission at all. `activeTab` does not help: it is granted by a
 * click on the toolbar icon or a shortcut, and only for the tab the user was on.
 */

type ChromeTab = {
  id?: number
  url?: string
  pendingUrl?: string
  title?: string
  pinned?: boolean
  incognito?: boolean
  windowId?: number
}
type TabsApi = {
  query(q: { currentWindow: boolean }): Promise<ChromeTab[]>
  create(p: { url: string; pinned?: boolean; active?: boolean; windowId?: number }): Promise<ChromeTab>
  update(id: number, p: { pinned?: boolean }): Promise<unknown>
  remove(ids: number | number[]): Promise<void>
  discard?(id: number): Promise<unknown>
}
type WindowsApi = { create(p: { url: string[]; focused?: boolean }): Promise<{ tabs?: ChromeTab[] } | undefined> }
type PermissionsApi = {
  contains(p: { permissions: string[] }): Promise<boolean>
  request(p: { permissions: string[] }): Promise<boolean>
}
type Chrome = { tabs?: TabsApi; windows?: WindowsApi; permissions?: PermissionsApi; extension?: { inIncognitoContext?: boolean } }
const chromeApi = (): Chrome | undefined => (globalThis as { chrome?: Chrome }).chrome

/** False in the plain web build, where there is no browser to read tabs from. */
export const tabsSupported = (): boolean => {
  const c = chromeApi()
  return !!(c?.tabs && c.permissions)
}

/** True in a private window: stashing is refused there so private browsing is never written to disk. */
export const inIncognito = (): boolean => chromeApi()?.extension?.inIncognitoContext === true

export const hasTabsPermission = async (): Promise<boolean> => {
  try {
    return (await chromeApi()?.permissions?.contains({ permissions: ['tabs'] })) === true
  } catch {
    return false
  }
}

/** Shows Chrome's permission prompt. Must be called straight from a click. */
export const requestTabsPermission = async (): Promise<boolean> => {
  try {
    return (await chromeApi()?.permissions?.request({ permissions: ['tabs'] })) === true
  } catch {
    return false
  }
}

export type WindowTabs = { tabs: RawTab[]; incognito: boolean }

/** The tabs of the window this page is in. Empty when unsupported. */
export const listWindowTabs = async (): Promise<WindowTabs> => {
  const api = chromeApi()?.tabs
  if (!api) return { tabs: [], incognito: false }
  const all = await api.query({ currentWindow: true })
  return {
    incognito: all.some((t) => t.incognito),
    // A tab still loading reports its address as pendingUrl.
    tabs: all.map((t) => ({ id: t.id, url: t.url || t.pendingUrl, title: t.title, pinned: t.pinned })),
  }
}

export const closeTabs = async (ids: number[]): Promise<void> => {
  const api = chromeApi()?.tabs
  if (!api || ids.length === 0) return
  for (let i = 0; i < ids.length; i += 50) await api.remove(ids.slice(i, i + 50)).catch(() => undefined)
}

export type OpenTarget = 'here' | 'window'
export type OpenItem = { url: string; pinned?: boolean }

/** Past this many tabs, restored tabs are put to sleep until clicked so 200 pages do not all load at once. */
const LAZY_OVER = 25

/**
 * Opens tabs in order (pinned first). Returns how many were opened. Inactive so the user stays on this page;
 * pinned state is restored. Large batches are discarded after creation (best effort).
 */
export const openTabs = async (items: OpenItem[], target: OpenTarget): Promise<number> => {
  const c = chromeApi()
  if (!c?.tabs || items.length === 0) return 0
  const lazy = items.length > LAZY_OVER
  const created: ChromeTab[] = []
  if (target === 'window' && c.windows) {
    const w = await c.windows.create({ url: items.map((i) => i.url), focused: true })
    created.push(...(w?.tabs ?? []))
    for (const [i, t] of created.entries())
      if (items[i]?.pinned && t.id !== undefined) await c.tabs.update(t.id, { pinned: true }).catch(() => undefined)
    if (lazy) await sleepTabs(c.tabs, created.slice(1))
    return created.length || items.length
  }
  for (const item of items) {
    try {
      created.push(await c.tabs.create({ url: item.url, pinned: item.pinned === true, active: false }))
    } catch {
      /* one bad address must not stop the rest */
    }
  }
  if (lazy) await sleepTabs(c.tabs, created)
  return created.length
}

const sleepTabs = async (api: TabsApi, tabs: ChromeTab[]): Promise<void> => {
  if (!api.discard) return
  for (const t of tabs) if (t.id !== undefined) await api.discard(t.id).catch(() => undefined)
}
