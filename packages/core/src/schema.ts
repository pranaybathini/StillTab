import { z } from 'zod'
import { ICON_SIZE, SIZE_LIMITS, type Placements } from './placement'
import { isWidgetId } from './widgets'
import { isWebUrl } from './url'
import { pruneToCatalogue, sanitizeCustomWidgets } from './customWidgets'
import { sanitizeCss } from './css'
import { cleanNotifyMessage } from './notificationCopy'
import { CORNER_ACTIONS } from './hotCorners'
import { DOCK_ALIGNS, DOCK_POSITIONS } from './dock'
import { clampIdleMinutes, IDLE_MODES } from './idle'
import { QUOTE_MODES } from './quotes'
import { TAB_GLYPHS, TAB_TILE_COLORS } from './tabAppearance'
import { cleanScreenName, normalizeScreens } from './screens'
import { ANALOG_HANDS, ANALOG_STYLES, CLOCK_FONTS, type Pinned, type WidgetId, type Workspace } from './types'

/**
 * Validation for a stored workspace. Saved data can be stale, hand-edited or
 * written by a newer or older build, and a bad value must never take the page
 * down. So parsing is lenient by design: every field falls back to its default,
 * list items that don't fit are dropped, and unknown fields are kept.
 * (Imports from a file are a stricter, separate path; see PRD 6.10.)
 */

const num = (fallback: number) => z.number().finite().catch(fallback)
const str = (fallback: string) => z.string().catch(fallback)
const bool = (fallback: boolean) => z.boolean().catch(fallback)
const optionalNum = z.number().finite().optional().catch(undefined)
const oneOf = <T extends string>(values: readonly T[], fallback: T) =>
  z.custom<T>((v) => typeof v === 'string' && (values as readonly string[]).includes(v)).catch(fallback)

/** An array that keeps the items that validate and drops the rest. A non-array becomes the fallback. */
const lenientArray = <T extends z.ZodType>(item: T, fallback: z.output<T>[]) =>
  z
    .array(z.unknown())
    .transform((items) =>
      items.flatMap((x) => {
        const r = item.safeParse(x)
        return r.success ? [r.data] : []
      }),
    )
    .catch(fallback)

// Custom ids pass here by shape; `sanitizeWorkspace` then prunes the ones whose widget no longer exists.
const widgetId = z.custom<WidgetId>((v) => typeof v === 'string' && isWidgetId(v))
const unique = <T>(xs: T[]) => [...new Set(xs)]

const shortcut = z.looseObject({
  id: z.string().min(1),
  title: z.string(),
  // Only web links: a backup cannot smuggle in javascript:, data: or file: shortcuts.
  url: z.string().refine(isWebUrl),
  monogram: z.string().optional().catch(undefined),
  icon: z.string().optional().catch(undefined),
  customIcon: z
    .string()
    .max(40_000)
    .regex(/^data:image\/(png|webp);base64,/)
    .optional()
    .catch(undefined),
  folder: z
    .string()
    .transform((n) => n.replace(/\s+/g, ' ').trim().slice(0, 24) || undefined)
    .optional()
    .catch(undefined),
})
const task = z.looseObject({
  id: z.string().min(1),
  title: z.string(),
  done: z.boolean().catch(false),
  createdAt: z.number().finite().catch(0),
  completedAt: optionalNum,
})
/** Each widget's bucket must be a plain object; anything else is dropped. */
const widgetDataSchema = z
  .record(z.string(), z.unknown())
  .transform(
    (all) =>
      Object.fromEntries(Object.entries(all).filter(([, v]) => typeof v === 'object' && v !== null && !Array.isArray(v))) as Record<
        string,
        Record<string, unknown>
      >,
  )
  .catch({})
/** Known widgets only; entries that are not finite numbers are dropped and out-of-range values pulled in. */
/** Generous: the canvas caps a widget to what fits, and a wide one must survive a reload. */
const STORED_MAX_W = 2400
const placementsSchema = z
  .record(z.string(), z.unknown())
  .transform((all) => {
    const out: Placements = {}
    for (const [id, v] of Object.entries(all)) {
      const p = z
        .object({
          fx: z.number().finite(),
          fy: z.number().finite(),
          w: z.number().finite(),
          h: z.number().finite().optional().catch(undefined),
        })
        .safeParse(v)
      if (!p.success || !isWidgetId(id)) continue
      const { fx, fy, w, h } = p.data
      const icon = id === 'embed' || id.startsWith('embed~')
      out[id] = {
        fx: Math.min(Math.max(fx, 0), 1),
        fy: Math.min(Math.max(fy, 0), 1),
        w: Math.min(Math.max(w, icon ? ICON_SIZE : SIZE_LIMITS.minW), STORED_MAX_W),
        ...(h === undefined ? {} : { h: Math.max(h, icon ? ICON_SIZE : SIZE_LIMITS.minH) }),
      }
    }
    return out
  })
  .catch({})
const pinnedSchema = (fallback: Pinned) =>
  z.looseObject({ left: lenientArray(widgetId, []).transform(unique), right: lenientArray(widgetId, []).transform(unique) }).catch(fallback)
const screenSchema = z.looseObject({
  id: z.string().min(1),
  name: z
    .string()
    .transform((n) => cleanScreenName(n) || 'Screen')
    .catch('Screen'),
  pinned: pinnedSchema({ left: [], right: [] }),
  placements: placementsSchema,
  page: z
    .object({
      showClock: z.boolean(),
      showDate: z.boolean(),
      showGreeting: z.boolean(),
      showSearch: z.boolean(),
      showShortcuts: z.boolean(),
      showQuote: z.boolean(),
      showAuthor: z.boolean(),
    })
    .optional()
    .catch(undefined),
})
const SOUNDS = ['rain', 'river', 'ocean', 'fire', 'city', 'white'] as const
const MODES = ['focus', 'short', 'long'] as const

const focusSchema = (d: Workspace['focus']) =>
  z
    .looseObject({
      mode: oneOf(MODES, d.mode),
      status: oneOf(['idle', 'running', 'paused'] as const, 'idle'),
      endsAt: optionalNum,
      remainingMs: optionalNum,
      taskId: z.string().optional().catch(undefined),
      plannedMs: optionalNum,
      durations: z
        .looseObject({ focus: num(d.durations.focus), short: num(d.durations.short), long: num(d.durations.long) })
        .catch(d.durations),
      sound: oneOf(SOUNDS, 'rain').optional().catch(undefined),
      volume: num(d.volume),
      soundWithFocus: bool(d.soundWithFocus),
      history: z.record(z.string(), z.number().finite()).catch({}),
    })
    // A run needs its clock data; without it the session cannot be resumed.
    .transform((f) =>
      (f.status === 'running' && f.endsAt === undefined) || (f.status === 'paused' && f.remainingMs === undefined)
        ? { ...f, status: 'idle' as const }
        : f,
    )
    .catch(d)

const weatherSchema = (d: Workspace['weather']) => {
  const fallback = { ...d, locate: d.locate === 'pending' ? ('idle' as const) : d.locate }
  return z
    .looseObject({
      unit: oneOf(['c', 'f'] as const, d.unit),
      // A request that was "pending" when the page closed can never finish.
      locate: oneOf(['idle', 'denied', 'unavailable'] as const, 'idle'),
      place: z
        .looseObject({
          name: z.string(),
          lat: z.number().finite(),
          lon: z.number().finite(),
          source: oneOf(['auto', 'manual', 'device'] as const, 'manual'),
        })
        .optional()
        .catch(undefined),
      // A cached forecast that doesn't fit is simply refetched.
      data: z
        .looseObject({
          fetchedAt: z.number().finite(),
          lat: z.number().finite(),
          lon: z.number().finite(),
          temp: z.number().finite(),
          code: z.number().finite(),
          isDay: z.boolean(),
          high: z.number().finite(),
          low: z.number().finite(),
          unit: oneOf(['c', 'f'] as const, 'c'),
          days: z.array(
            z.looseObject({ date: z.string(), code: z.number().finite(), high: z.number().finite(), low: z.number().finite() }),
          ),
        })
        .optional()
        .catch(undefined),
    })
    .catch(fallback)
}

export const workspaceSchema = (d: Workspace) =>
  z.looseObject({
    name: str(d.name),
    backgroundId: str(d.backgroundId),
    readability: num(d.readability),
    blur: num(d.blur),
    appearance: oneOf(['auto', 'light', 'dark'] as const, d.appearance),
    accent: oneOf(['lichen', 'tide', 'dune', 'heather', 'mist'] as const, d.accent),
    widgetStyle: oneOf(['glass', 'clear', 'solid', 'tinted'] as const, d.widgetStyle),
    quietShowClock: z.boolean().catch(d.quietShowClock),
    quietSoundButton: z.boolean().catch(d.quietSoundButton),
    quietSound: oneOf(SOUNDS, d.quietSound),
    glassEffects: z.boolean().catch(d.glassEffects),
    glassOpacity: z.number().min(0.3).max(1).catch(d.glassOpacity),
    barOpacity: z.number().min(0).max(1).catch(d.barOpacity),
    shortcutOpacity: z.number().min(0.1).max(1).catch(d.shortcutOpacity),
    shortcutColor: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .catch(d.shortcutColor),
    showShortcutAdd: bool(d.showShortcutAdd),
    showGameRoom: bool(d.showGameRoom),
    backgroundSound: bool(d.backgroundSound),
    clockFont: oneOf(CLOCK_FONTS, d.clockFont),
    clockFace: oneOf(['digital', 'analog'] as const, d.clockFace),
    analogStyle: oneOf(ANALOG_STYLES, d.analogStyle),
    analogHands: oneOf(ANALOG_HANDS, d.analogHands),
    analogSeconds: bool(d.analogSeconds),
    analogSweep: bool(d.analogSweep),
    quoteMode: oneOf(QUOTE_MODES, d.quoteMode),
    layout: oneOf(['centered', 'anchored', 'quiet'] as const, d.layout),
    hour12: bool(d.hour12),
    showDate: bool(d.showDate),
    quietClock: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }).catch(d.quietClock),
    quietDock: z
      .object({
        position: oneOf(DOCK_POSITIONS, d.quietDock.position),
        align: oneOf(DOCK_ALIGNS, d.quietDock.align),
        autoHide: bool(d.quietDock.autoHide),
        minimal: z.boolean().optional().catch(undefined),
      })
      .catch(d.quietDock),
    showClock: bool(d.showClock),
    showGreeting: bool(d.showGreeting),
    showSearch: bool(d.showSearch),
    keepClockClear: bool(d.keepClockClear),
    showShortcuts: bool(d.showShortcuts),
    showQuote: bool(d.showQuote),
    showAuthor: bool(d.showAuthor),
    searchEngine: oneOf(['google', 'duckduckgo', 'bing', 'ecosia'] as const, d.searchEngine),
    enabled: lenientArray(widgetId, d.enabled).transform(unique),
    pinned: pinnedSchema(d.pinned),
    shortcuts: lenientArray(shortcut, d.shortcuts),
    tasks: lenientArray(task, d.tasks),
    note: str(d.note),
    intention: z.looseObject({ day: str(''), text: str('') }).catch(d.intention),
    focus: focusSchema(d.focus),
    breathe: z
      .looseObject({
        sound: oneOf(['off', 'tone', 'bells', 'both'] as const, 'off'),
        volume: z.number().finite().min(0).max(1).catch(d.breathe.volume),
      })
      .catch(d.breathe),
    weather: weatherSchema(d.weather),
    clockCities: lenientArray(z.string(), d.clockCities),
    hintDismissed: bool(d.hintDismissed),
    notifyAsked: bool(d.notifyAsked),
    widgetData: widgetDataSchema,
    customWidgets: z
      .unknown()
      .transform((raw) => (raw === undefined ? d.customWidgets : sanitizeCustomWidgets(raw).widgets))
      .catch(d.customWidgets),
    placements: placementsSchema,
    screens: lenientArray(screenSchema, []),
    activeScreenId: z.string().min(1).catch(d.activeScreenId),
    screenName: z
      .string()
      .transform((n) => cleanScreenName(n) || d.screenName)
      .catch(d.screenName),
    screenOrder: lenientArray(z.string().min(1), []),
    screenTransition: oneOf(['slide', 'fade', 'zoom', 'none'] as const, d.screenTransition),
    dock: z
      .looseObject({
        position: oneOf(DOCK_POSITIONS, d.dock.position),
        align: oneOf(DOCK_ALIGNS, d.dock.align),
        autoHide: bool(d.dock.autoHide),
        minimal: z.boolean().optional().catch(undefined),
      })
      .catch(d.dock),
    hotCorners: z
      .looseObject({
        topLeft: oneOf(CORNER_ACTIONS, 'none'),
        topRight: oneOf(CORNER_ACTIONS, 'none'),
        bottomLeft: oneOf(CORNER_ACTIONS, 'none'),
        bottomRight: oneOf(CORNER_ACTIONS, 'none'),
      })
      .catch(d.hotCorners),
    idle: z
      .looseObject({
        minutes: z.number().finite().transform(clampIdleMinutes).catch(d.idle.minutes),
        mode: oneOf(IDLE_MODES, d.idle.mode),
      })
      .catch(d.idle),
    // Sanitized on every load, so a hand-edited or imported file can never smuggle in a remote reference.
    customCss: z
      .string()
      .catch('')
      .transform((css) => sanitizeCss(css).css),
    tabTitle: z
      .string()
      .transform((t) => t.replace(/\s+/g, ' ').trim().slice(0, 60) || d.tabTitle)
      .catch(d.tabTitle),
    tabIcon: oneOf(['default', 'glyph', 'emoji', 'letter', 'clock'] as const, d.tabIcon),
    tabGlyph: oneOf(TAB_GLYPHS, d.tabGlyph),
    tabTileColor: oneOf(TAB_TILE_COLORS, d.tabTileColor),
    tabEmoji: z
      .string()
      .transform((e) => [...e.trim()].slice(0, 4).join('') || d.tabEmoji)
      .catch(d.tabEmoji),
    tabTitleShowsTimer: bool(d.tabTitleShowsTimer),
    notifyPrefs: z
      .looseObject({
        focusDone: bool(d.notifyPrefs.focusDone),
        breakDone: bool(d.notifyPrefs.breakDone),
        focusMessage: z.string().transform(cleanNotifyMessage).catch(''),
        breakMessage: z.string().transform(cleanNotifyMessage).catch(''),
      })
      .catch(d.notifyPrefs),
  })

/**
 * Turns whatever was stored into a valid workspace. Never throws: anything
 * unusable falls back to `defaults`, so the page always renders.
 */
export const sanitizeWorkspace = (stored: unknown, defaults: Workspace): Workspace => {
  const parsed = workspaceSchema(defaults).safeParse(stored)
  if (!parsed.success) return defaults
  const ws = parsed.data as Workspace
  // The old white default was between slider steps. Keep all user-selected tints.
  if (ws.shortcutOpacity === 0.72 && ws.shortcutColor === '#ffffff' && stored && typeof stored === 'object' && !('barOpacity' in stored)) {
    ws.shortcutOpacity = defaults.shortcutOpacity
  }
  // Older files switched the quote off with `quoteMode: 'off'`; that is now the "Quote" switch.
  const migrated = ws.quoteMode === 'off' ? { ...ws, quoteMode: 'daily' as const, showQuote: false } : ws
  return normalizeScreens(pruneToCatalogue(migrated))
}
