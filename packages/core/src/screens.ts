import type { PageShow, Pinned, Screen, WidgetId, Workspace } from './types'

/**
 * Screens: several pages of widgets, switched with a swipe.
 *
 * The workspace's top-level `pinned` and `placements` ALWAYS describe the
 * active screen, so the canvas, dock and Studio never need to know screens
 * exist. The other screens are parked in `screens`; activating one swaps its
 * data with the active data. A widget lives on one screen only. All functions
 * here are pure and return only the screen fields (spread them into the store).
 */

export const MAX_SCREENS = 5
export const MAX_SCREEN_NAME = 20
export const FIRST_SCREEN_ID = 'screen-1'
export const DEFAULT_SCREEN_NAME = 'Home'

export const PAGE_KEYS = ['showClock', 'showDate', 'showGreeting', 'showSearch', 'showShortcuts', 'showQuote', 'showAuthor'] as const

export type ScreenState = Pick<Workspace, 'pinned' | 'placements' | 'screens' | 'activeScreenId' | 'screenName' | 'screenOrder'> & PageShow

const SCREEN_KEYS = ['pinned', 'placements', 'screens', 'activeScreenId', 'screenName', 'screenOrder', ...PAGE_KEYS] as const

/** The "on the page" switches of the active screen. */
export const pagePick = (s: PageShow): PageShow => Object.fromEntries(PAGE_KEYS.map((k) => [k, s[k]])) as PageShow
const pick = (s: ScreenState): ScreenState => Object.fromEntries(SCREEN_KEYS.map((k) => [k, s[k]])) as ScreenState

const EMPTY_PINNED = (): Pinned => ({ left: [], right: [] })
const pinnedIds = (p: Pinned): WidgetId[] => [...p.left, ...p.right]

/** Collapses whitespace and cuts to the limit; may return ''. */
export const cleanScreenName = (name: string): string => name.replace(/\s+/g, ' ').trim().slice(0, MAX_SCREEN_NAME)

/** Every screen in order, with whether it is the active one. */
export const screenList = (
  s: Pick<ScreenState, 'screens' | 'screenOrder' | 'activeScreenId' | 'screenName'>,
): { id: string; name: string; active: boolean }[] => {
  const all = new Map<string, string>([[s.activeScreenId, s.screenName], ...s.screens.map((x) => [x.id, x.name] as const)])
  return s.screenOrder.flatMap((id) => (all.has(id) ? [{ id, name: all.get(id) as string, active: id === s.activeScreenId }] : []))
}

export const screenIndex = (s: ScreenState): number => s.screenOrder.indexOf(s.activeScreenId)

/** Adds a parked, empty screen (it does not become active). Does nothing at the maximum. */
export const addScreen = (s: ScreenState, id: string, name?: string): ScreenState => {
  if (s.screenOrder.length >= MAX_SCREENS || s.screenOrder.includes(id)) return s
  const label = cleanScreenName(name ?? '') || `Screen ${s.screenOrder.length + 1}`
  return {
    ...pick(s),
    screens: [...s.screens, { id, name: label, pinned: EMPTY_PINNED(), placements: {}, page: pagePick(s) }],
    screenOrder: [...s.screenOrder, id],
  }
}

/** Renames a screen to 1-20 characters; an empty name leaves it unchanged. */
export const renameScreen = (s: ScreenState, id: string, name: string): ScreenState => {
  const label = cleanScreenName(name)
  if (!label) return s
  if (id === s.activeScreenId) return { ...pick(s), screenName: label }
  if (!s.screens.some((x) => x.id === id)) return s
  return { ...pick(s), screens: s.screens.map((x) => (x.id === id ? { ...x, name: label } : x)) }
}

/** Moves a screen one place earlier (-1) or later (1) in the order. */
export const moveScreen = (s: ScreenState, id: string, dir: -1 | 1): ScreenState => {
  const i = s.screenOrder.indexOf(id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= s.screenOrder.length) return s
  const order = [...s.screenOrder]
  ;[order[i], order[j]] = [order[j], order[i]]
  return { ...pick(s), screenOrder: order }
}

/** Makes `id` the active screen by swapping its data with the active data. */
export const activateScreen = (s: ScreenState, id: string): ScreenState => {
  if (id === s.activeScreenId) return s
  const target = s.screens.find((x) => x.id === id)
  if (!target) return s
  const leaving: Screen = { id: s.activeScreenId, name: s.screenName, pinned: s.pinned, placements: s.placements, page: pagePick(s) }
  return {
    ...pick(s),
    ...(target.page ?? pagePick(s)),
    pinned: target.pinned,
    placements: target.placements,
    activeScreenId: target.id,
    screenName: target.name,
    screens: [...s.screens.filter((x) => x.id !== id), leaving],
  }
}

/** Id of the neighbouring screen, or undefined at either end (no wrap-around). */
export const nextScreen = (s: ScreenState): string | undefined => s.screenOrder[screenIndex(s) + 1]
export const prevScreen = (s: ScreenState): string | undefined => {
  const i = screenIndex(s)
  return i > 0 ? s.screenOrder[i - 1] : undefined
}

/**
 * Deletes a screen; the last one cannot be deleted. Its widgets are not moved:
 * they simply become unpinned (still enabled, so they stay in the dock) and
 * its free positions are dropped. Deleting the active screen lands on the
 * previous one, or the next if it was first.
 */
export const removeScreen = (s: ScreenState, id: string): ScreenState => {
  const i = s.screenOrder.indexOf(id)
  if (i < 0 || s.screenOrder.length <= 1) return s
  const landing = s.screenOrder[i > 0 ? i - 1 : 1]
  const base: ScreenState = { ...pick(s), screenOrder: s.screenOrder.filter((x) => x !== id) }
  if (id !== s.activeScreenId) return { ...base, screens: s.screens.filter((x) => x.id !== id) }
  const target = s.screens.find((x) => x.id === landing)
  if (!target) return s
  return {
    ...base,
    ...(target.page ?? pagePick(s)),
    pinned: target.pinned,
    placements: target.placements,
    activeScreenId: target.id,
    screenName: target.name,
    screens: s.screens.filter((x) => x.id !== landing),
  }
}

/**
 * Moves a widget from the active screen to another one: it leaves this page (and its free position) and is
 * pinned on the target, which places it afresh. Does nothing for the active screen, an unknown screen, or a
 * widget that is not pinned here.
 */
export const moveWidgetToScreen = (s: ScreenState, id: WidgetId, targetId: string): ScreenState => {
  if (targetId === s.activeScreenId || !s.screens.some((x) => x.id === targetId) || !pinnedIds(s.pinned).includes(id)) return s
  const { [id]: _gone, ...placements } = s.placements
  void _gone
  return {
    ...pick(s),
    pinned: without(s.pinned, (w) => w === id),
    placements,
    screens: s.screens.map((x) =>
      x.id === targetId ? { ...x, pinned: { ...without(x.pinned, (w) => w === id), right: [...x.pinned.right, id] } } : x,
    ),
  }
}

/** Which other screen a widget is pinned on, if any (for "on Screen X" hints). */
export const screenOfWidget = (s: Pick<ScreenState, 'screens'>, id: WidgetId): { id: string; name: string } | undefined => {
  const hit = s.screens.find((x) => pinnedIds(x.pinned).includes(id))
  return hit && { id: hit.id, name: hit.name }
}

const without = (p: Pinned, drop: (id: WidgetId) => boolean): Pinned => ({
  left: p.left.filter((w) => !drop(w)),
  right: p.right.filter((w) => !drop(w)),
})

/**
 * Keeps "a widget lives on one screen" true: a parked screen loses any widget
 * that is pinned on the active screen or no longer enabled (and its placement).
 * Returns the same array when nothing changed.
 */
export const reconcileScreens = (s: Pick<Workspace, 'pinned' | 'enabled' | 'screens'>): Screen[] => {
  const taken = new Set<WidgetId>(pinnedIds(s.pinned))
  let changed = false
  const out = s.screens.map((x) => {
    const pinned = without(x.pinned, (w) => taken.has(w) || !s.enabled.includes(w))
    pinnedIds(pinned).forEach((w) => taken.add(w))
    if (pinnedIds(pinned).length === pinnedIds(x.pinned).length) return x
    changed = true
    const keep = new Set<string>(pinnedIds(pinned))
    return { ...x, pinned, placements: Object.fromEntries(Object.entries(x.placements).filter(([k]) => keep.has(k))) }
  })
  return changed ? out : s.screens
}

/**
 * Makes loaded data consistent (stored data can be stale or hand-edited):
 * unique ids, at most MAX_SCREENS, a complete order, no widget on two screens.
 */
export const normalizeScreens = <T extends ScreenState>(ws: T): T => {
  const seen = new Set<string>([ws.activeScreenId])
  const parked = ws.screens.filter((x) => !seen.has(x.id) && !!seen.add(x.id)).slice(0, MAX_SCREENS - 1)
  const ids = [ws.activeScreenId, ...parked.map((x) => x.id)]
  const order = [...new Set(ws.screenOrder.filter((id) => ids.includes(id)))]
  const taken = new Set<WidgetId>(pinnedIds(ws.pinned))
  const screens = parked.map((x) => {
    const pinned = without(x.pinned, (w) => taken.has(w))
    pinnedIds(pinned).forEach((w) => taken.add(w))
    return { ...x, pinned }
  })
  return { ...ws, screens, screenOrder: [...order, ...ids.filter((id) => !order.includes(id))] }
}

/**
 * The widgets the dock shows on the active screen: everything enabled except weather (it lives in the top bar)
 * and widgets that belong to another screen. Those appear in that screen's dock instead.
 */
export const dockWidgets = (s: Pick<Workspace, 'enabled' | 'screens'>): WidgetId[] => {
  const elsewhere = new Set<WidgetId>(s.screens.flatMap((x) => pinnedIds(x.pinned)))
  return s.enabled.filter((id) => id !== 'weather' && !elsewhere.has(id))
}
