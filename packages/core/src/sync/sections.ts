import { MAX_CSS_LENGTH } from '../css'
import { PAGE_KEYS, pagePick } from '../screens'
import { sanitizeWorkspace } from '../schema'
import { normaliseUrl } from '../url'
import type { Shortcut, Workspace } from '../types'
import { isPlain } from './hash'
import { MAX_SYNC_SHORTCUTS, type ShortcutsValue, type Tombstone } from './shortcutsMerge'

/**
 * What is shared between devices, and nothing else. Each section is picked field by field from an explicit list, so a
 * field added to the workspace later is NOT synced until someone decides it should be.
 *
 * Never synced (and why):
 *  - tasks, notes, intention, gratitude and other widget data: personal text. (Only the Countdown label and date go.)
 *  - focus timer state and history: per-device and time-critical.
 *  - weather place and cached forecast: a location, and refetched anyway. Only the unit goes.
 *  - calendar and Todoist links, tokens, caches (`stilltab:secret:*`, `stilltab:cache:*`): secrets stay on the device.
 *  - the custom background photo or video: far over the 8 KB item limit. A device that picks one keeps its own.
 *  - which profile is active, hints and permission flags: per device.
 * Custom CSS is its own section, last in priority: up to 20 KB, so it is the first thing dropped when space runs out.
 */

export const SECTION_IDS = ['look', 'controls', 'shortcuts', 'widgets', 'custom', 'css'] as const
export type SectionId = (typeof SECTION_IDS)[number]
export const isSectionId = (v: string): v is SectionId => (SECTION_IDS as readonly string[]).includes(v)

export type SectionValue = Record<string, unknown>
export type Extracted = Record<SectionId, SectionValue>
export type Incoming = Partial<Record<SectionId, unknown>>

export const SECTION_LABELS: Record<SectionId, string> = {
  look: 'Photo and style',
  controls: 'Dock, hot corners and idle mode',
  shortcuts: 'Shortcuts',
  widgets: 'Widgets and screens',
  custom: 'Your own widgets',
  css: 'Custom CSS',
}

const LOOK_KEYS = [
  'name',
  'readability',
  'blur',
  'appearance',
  'accent',
  'glassEffects',
  'quietShowClock',
  'quietSoundButton',
  'quietSound',
  'glassOpacity',
  'barOpacity',
  'shortcutOpacity',
  'shortcutColor',
  'showShortcutAdd',
  'showGameRoom',
  'backgroundSound',
  'clockFont',
  'clockFace',
  'analogStyle',
  'analogHands',
  'analogSeconds',
  'analogSweep',
  'quoteMode',
  'layout',
  'quietClock',
  'hour12',
  'searchEngine',
  'tabTitle',
  'tabIcon',
  'tabEmoji',
  'tabGlyph',
  'tabTileColor',
  'tabTitleShowsTimer',
  'notifyPrefs',
] as const satisfies readonly (keyof Workspace)[]
const CONTROLS_KEYS = ['dock', 'quietDock', 'hotCorners', 'idle', 'screenTransition'] as const satisfies readonly (keyof Workspace)[]
const LOCAL_BACKGROUNDS = ['custom', 'customVideo']

const pickKeys = (src: object, keys: readonly string[]): SectionValue => {
  const out: SectionValue = {}
  for (const k of keys)
    if (Object.hasOwn(src, k) && (src as Record<string, unknown>)[k] !== undefined) out[k] = (src as Record<string, unknown>)[k]
  return out
}
const rec = (v: unknown): Record<string, unknown> | undefined => (isPlain(v) ? v : undefined)
const text = (v: unknown, max: number): string | undefined => (typeof v === 'string' ? v.slice(0, max) : undefined)

const cleanShortcut = (v: unknown): Shortcut | undefined => {
  const r = rec(v)
  const id = text(r?.id, 64)
  const title = text(r?.title, 100)
  const url = typeof r?.url === 'string' ? normaliseUrl(r.url.slice(0, 2048)) : null
  if (!r || !id || title === undefined || !url) return undefined
  const monogram = text(r.monogram, 2)
  const icon = text(r.icon, 32)
  const folder = text(r.folder, 24)?.replace(/\s+/g, ' ').trim()
  return { id, title, url, ...(monogram ? { monogram } : {}), ...(icon ? { icon } : {}), ...(folder ? { folder } : {}) }
}

/** Reads a shortcuts section defensively (also used on this device's own list). Never throws. */
export const readShortcutsValue = (raw: unknown): ShortcutsValue => {
  const r = rec(raw)
  const seen = new Set<string>()
  const items: Shortcut[] = []
  for (const x of Array.isArray(r?.items) ? r.items : []) {
    const s = cleanShortcut(x)
    if (!s || seen.has(s.id) || items.length >= MAX_SYNC_SHORTCUTS) continue
    seen.add(s.id)
    items.push(s)
  }
  const gone: Tombstone[] = []
  for (const g of Array.isArray(r?.gone) ? r.gone : []) {
    const t = rec(g)
    const id = text(t?.id, 64)
    if (id && typeof t?.at === 'number' && Number.isFinite(t.at) && t.at >= 0) gone.push({ id, at: t.at })
  }
  return { items, gone: gone.slice(0, 200) }
}

const screensOf = (ws: Workspace) => [
  { id: ws.activeScreenId, name: ws.screenName, pinned: ws.pinned, placements: ws.placements, page: pagePick(ws) },
  ...ws.screens,
]

/** This device's value for every section. `gone` is this device's shortcut tombstones. */
export const extractSections = (ws: Workspace, gone: Tombstone[]): Extracted => {
  const countdown = rec(ws.widgetData.countdown)
  return {
    look: {
      ...pickKeys(ws, LOOK_KEYS),
      ...(LOCAL_BACKGROUNDS.includes(ws.backgroundId) ? {} : { backgroundId: ws.backgroundId }),
    },
    controls: pickKeys(ws, CONTROLS_KEYS),
    shortcuts: { items: readShortcutsValue({ items: ws.shortcuts }).items, gone },
    widgets: {
      enabled: ws.enabled,
      clockCities: ws.clockCities,
      breathe: ws.breathe,
      weatherUnit: ws.weather.unit,
      focusPrefs: pickKeys(ws.focus, ['durations', 'sound', 'volume', 'soundWithFocus']),
      ...(countdown ? { countdown: pickKeys(countdown, ['label', 'date']) } : {}),
      screenOrder: ws.screenOrder,
      screens: screensOf(ws),
    },
    custom: { customWidgets: ws.customWidgets },
    css: { customCss: ws.customCss },
  }
}

const withKeys = (ws: Workspace, v: Record<string, unknown>, keys: readonly string[]): Workspace => ({ ...ws, ...pickKeys(v, keys) })

const applyScreens = (ws: Workspace, v: Record<string, unknown>): Workspace => {
  const list = (Array.isArray(v.screens) ? v.screens : [])
    .map(rec)
    .filter((s): s is Record<string, unknown> => !!s && typeof s.id === 'string')
  if (list.length === 0) return ws
  // Which screen is showing is this device's business: keep it unless the other devices removed it.
  const active = list.find((s) => s.id === ws.activeScreenId) ?? list[0]
  const page = rec(active.page)
  return {
    ...ws,
    ...(page ? pickKeys(page, PAGE_KEYS) : {}),
    activeScreenId: active.id as string,
    screenName: typeof active.name === 'string' ? active.name : ws.screenName,
    pinned: (active.pinned ?? ws.pinned) as Workspace['pinned'],
    placements: (active.placements ?? ws.placements) as Workspace['placements'],
    screens: list.filter((s) => s !== active) as unknown as Workspace['screens'],
    screenOrder: (Array.isArray(v.screenOrder) ? v.screenOrder : list.map((s) => s.id)) as string[],
  }
}

const applyWidgets = (ws: Workspace, v: Record<string, unknown>): Workspace => {
  const focusPrefs = rec(v.focusPrefs)
  const countdown = rec(v.countdown)
  return applyScreens(
    {
      ...ws,
      ...(Array.isArray(v.enabled) ? { enabled: v.enabled as Workspace['enabled'] } : {}),
      ...(Array.isArray(v.clockCities) ? { clockCities: v.clockCities as string[] } : {}),
      ...(rec(v.breathe) ? { breathe: v.breathe as Workspace['breathe'] } : {}),
      ...(v.weatherUnit === 'c' || v.weatherUnit === 'f' ? { weather: { ...ws.weather, unit: v.weatherUnit } } : {}),
      ...(focusPrefs ? { focus: { ...ws.focus, ...pickKeys(focusPrefs, ['durations', 'sound', 'volume', 'soundWithFocus']) } } : {}),
      ...(countdown
        ? {
            widgetData: {
              ...ws.widgetData,
              countdown: { ...ws.widgetData.countdown, ...(pickKeys(countdown, ['label', 'date']) as Record<string, string>) },
            },
          }
        : {}),
    },
    v,
  )
}

/**
 * Applies incoming sections to `ws` and returns a validated workspace. Only whitelisted fields are read; everything
 * then goes through `sanitizeWorkspace` (this device's workspace as the fallback), so a malformed, hostile or
 * newer-shaped value can only ever leave the current setting in place.
 */
export const applySections = (ws: Workspace, incoming: Incoming): Workspace => {
  let next = ws
  const look = rec(incoming.look)
  if (look) {
    next = withKeys(next, look, LOOK_KEYS)
    if (typeof look.backgroundId === 'string' && look.backgroundId.length <= 64 && !LOCAL_BACKGROUNDS.includes(look.backgroundId)) {
      next = { ...next, backgroundId: look.backgroundId }
    }
  }
  const controls = rec(incoming.controls)
  if (controls) next = withKeys(next, controls, CONTROLS_KEYS)
  if (incoming.shortcuts !== undefined && rec(incoming.shortcuts)) {
    const localIcons = new Map(ws.shortcuts.filter((s) => s.customIcon).map((s) => [s.id, s.customIcon]))
    next = {
      ...next,
      shortcuts: readShortcutsValue(incoming.shortcuts).items.map((s) => {
        const customIcon = localIcons.get(s.id)
        return customIcon ? { ...s, customIcon } : s
      }),
    }
  }
  const custom = rec(incoming.custom)
  if (custom && Array.isArray(custom.customWidgets)) next = { ...next, customWidgets: custom.customWidgets as Workspace['customWidgets'] }
  const widgets = rec(incoming.widgets)
  if (widgets) next = applyWidgets(next, widgets)
  const css = rec(incoming.css)
  if (css && typeof css.customCss === 'string') next = { ...next, customCss: css.customCss.slice(0, MAX_CSS_LENGTH) }
  return sanitizeWorkspace(next, ws)
}
