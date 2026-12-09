import type { CustomWidgetId, FirstPartyId, InstanceWidgetId, MultiWidgetId, PinSide, Pinned, WidgetId, Workspace } from './types'
import { CUSTOM_ID_PATTERN } from './widgetDefinition/definition'

/** Order in which widgets appear in the dock and in Studio. */
export const WIDGET_ORDER = [
  'tasks',
  'focus',
  'breathe',
  'notes',
  'intention',
  'gratitude',
  'countdown',
  'clocks',
  'weather',
  'calendar',
  'todoist',
  'stash',
  'calculator',
  'converter',
  'password',
  'bookmarks',
  'timetracker',
  'embed',
] as const

/** A quiet default: three widgets in the dock, none pinned. */
export const DEFAULT_ENABLED: readonly WidgetId[] = ['tasks', 'focus', 'breathe', 'weather']

type Layout = { enabled: WidgetId[]; pinned: Pinned }

export const isCustomWidgetId = (id: string): id is CustomWidgetId => CUSTOM_ID_PATTERN.test(id)
export const isFirstPartyId = (id: string): id is FirstPartyId => (WIDGET_ORDER as readonly string[]).includes(id)

/** Widgets that can be added more than once: their data lives in the per-widget bucket, keyed by the copy's id. */
export const MULTI_WIDGETS = ['embed', 'countdown', 'timetracker', 'notes', 'calendar', 'clocks'] as const
const INSTANCE_ID_PATTERN = /^(embed|countdown|timetracker|notes|calendar|clocks)~[a-z0-9]{4,24}$/
export const isMultiWidget = (id: string): id is MultiWidgetId => (MULTI_WIDGETS as readonly string[]).includes(id)
export const isInstanceId = (id: string): id is InstanceWidgetId => INSTANCE_ID_PATTERN.test(id)
/** The catalogue entry a widget is drawn from: a copy maps to its first-party widget. */
export const baseOf = (id: WidgetId): FirstPartyId | CustomWidgetId =>
  isInstanceId(id) ? (id.slice(0, id.indexOf('~')) as FirstPartyId) : id
/** A fresh copy id; `rand` supplies the random part (crypto-backed in the app). */
export const makeInstanceId = (base: MultiWidgetId, rand: string): InstanceWidgetId =>
  `${base}~${rand
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 12)
    .padEnd(4, '0')}`

export const isWidgetId = (id: string): id is WidgetId => isFirstPartyId(id) || isCustomWidgetId(id) || isInstanceId(id)

/** First-party widgets in catalogue order, then custom ones in the order they were given. */
const inCatalogueOrder = (ids: WidgetId[]): WidgetId[] => [
  ...WIDGET_ORDER.filter((w) => ids.includes(w)),
  ...ids.filter(isInstanceId),
  ...ids.filter(isCustomWidgetId),
]
export const allPinned = (p: Pinned): WidgetId[] => [...p.left, ...p.right]
const unpin = (p: Pinned, id: WidgetId): Pinned => ({ left: p.left.filter((w) => w !== id), right: p.right.filter((w) => w !== id) })
const sideOf = (p: Pinned, id: WidgetId): PinSide | undefined => (p.left.includes(id) ? 'left' : p.right.includes(id) ? 'right' : undefined)

/** Turning a widget off also unpins it. */
export const toggleEnabled = ({ enabled, pinned }: Layout, id: WidgetId): Layout =>
  enabled.includes(id)
    ? { enabled: enabled.filter((w) => w !== id), pinned: unpin(pinned, id) }
    : { enabled: inCatalogueOrder([...enabled, id]), pinned }

/** Turns a widget on and pins it to the page in one step (the picker's click, and the dock's). */
export const enableAndPin = ({ enabled, pinned }: Layout, id: WidgetId): Layout => ({
  enabled: enabled.includes(id) ? enabled : inCatalogueOrder([...enabled, id]),
  pinned: sideOf(pinned, id) ? pinned : { ...pinned, right: [...pinned.right, id] },
})

/** Pinning a widget also turns it on. */
export const togglePinned = ({ enabled, pinned }: Layout, id: WidgetId): Layout => ({
  pinned: sideOf(pinned, id) ? unpin(pinned, id) : { ...pinned, right: [...pinned.right, id] },
  enabled: enabled.includes(id) ? enabled : inCatalogueOrder([...enabled, id]),
})

/** Move a pinned widget to `side` at `index` (used by drag and drop). */
export const placePinned = (pinned: Pinned, id: WidgetId, side: PinSide, index: number): Pinned => {
  let i = index
  // Removing the item first shifts later indices on the same side.
  if (sideOf(pinned, id) === side && pinned[side].indexOf(id) < index) i -= 1
  const next = unpin(pinned, id)
  const list = [...next[side]]
  list.splice(Math.max(0, Math.min(i, list.length)), 0, id)
  return { ...next, [side]: list }
}

type Removable = Pick<Workspace, 'enabled' | 'pinned' | 'placements' | 'widgetData'>

/** Undo of turning `id` off: puts it back as it was in `before` (page spot, copy data), keeping other later changes. */
export const restoreWidget = (now: Removable, before: Removable, id: WidgetId): Removable => {
  if (now.enabled.includes(id)) return now
  const side = sideOf(before.pinned, id)
  const spot = before.placements[id]
  return {
    enabled: inCatalogueOrder([...now.enabled, id]),
    pinned: side ? placePinned(now.pinned, id, side, before.pinned[side].indexOf(id)) : now.pinned,
    placements: spot ? { ...now.placements, [id]: spot } : now.placements,
    widgetData: Object.hasOwn(before.widgetData, id) ? { ...now.widgetData, [id]: before.widgetData[id] } : now.widgetData,
  }
}

/** Swap a pinned widget with its neighbour on the same side. */
export const nudgePinned = (pinned: Pinned, id: WidgetId, dir: -1 | 1): Pinned => {
  const side = sideOf(pinned, id)
  if (!side) return pinned
  const list = [...pinned[side]]
  const i = list.indexOf(id)
  const j = i + dir
  if (j < 0 || j >= list.length) return pinned
  ;[list[i], list[j]] = [list[j], list[i]]
  return { ...pinned, [side]: list }
}
