import { sanitizeWorkspace } from './schema'
import { DEFAULT_ENABLED } from './widgets'
import { DEFAULT_NOTIFY_PREFS } from './notificationCopy'
import { defaultDock } from './dock'
import { defaultHotCorners } from './hotCorners'
import { defaultIdle } from './idle'
import { DEFAULT_SCREEN_NAME, FIRST_SCREEN_ID } from './screens'
import type { ArcadeState } from './arcade/types'
import type { StashState } from './stash'
import type { Shortcut, Workspace } from './types'

/** Bump when the persisted shape changes, and add a step to `migrate`. */
export const WORKSPACE_VERSION = 3
export const EXPORT_FORMAT = 'stilltab.workspace'

/** Id of the default photo. The extension's background catalogue must contain it. */
export const DEFAULT_BACKGROUND_ID = 'still-lake'

/** Default tiles use the extension's own icon set, so a fresh install needs no network and shows no placeholders. */
export const defaultShortcuts = (): Shortcut[] => [
  { id: 's-gmail', title: 'Gmail', url: 'https://mail.google.com', icon: 'mail' },
  { id: 's-calendar', title: 'Calendar', url: 'https://calendar.google.com', icon: 'calendar' },
  { id: 's-youtube', title: 'YouTube', url: 'https://www.youtube.com', icon: 'film' },
  { id: 's-drive', title: 'Drive', url: 'https://drive.google.com', icon: 'folder' },
  { id: 's-news', title: 'The Guardian', url: 'https://www.theguardian.com', icon: 'newspaper' },
  { id: 's-spotify', title: 'Spotify', url: 'https://open.spotify.com', icon: 'music' },
]

export const DEFAULT_TAB_TITLE = 'New Tab'
/** A crescent moon: calm, reads clearly at 16px on light and dark tab strips, and fits a quiet new-tab page. */
export const DEFAULT_TAB_EMOJI = '🌙'

export const createWorkspace = (_now = Date.now()): Workspace => ({
  name: '',
  backgroundId: DEFAULT_BACKGROUND_ID,
  readability: 0.1,
  blur: 0,
  appearance: 'dark',
  accent: 'lichen',
  widgetStyle: 'glass',
  glassEffects: true,
  quietShowClock: true,
  quietSoundButton: true,
  quietSound: 'rain',
  glassOpacity: 0.82,
  barOpacity: 0.26,
  shortcutOpacity: 0.15,
  shortcutColor: '#ffffff',
  showShortcutAdd: true,
  showGameRoom: true,
  backgroundSound: false,
  clockFont: 'system',
  clockFace: 'digital',
  analogStyle: 'classic',
  analogHands: 'slim',
  analogSeconds: true,
  analogSweep: true,
  quoteMode: 'daily',
  layout: 'centered',
  quietClock: { x: 0.5, y: 0.5 },
  quietDock: defaultDock(),
  hour12: false,
  showDate: true,
  showClock: true,
  showGreeting: true,
  showSearch: true,
  keepClockClear: true,
  showShortcuts: true,
  showQuote: true,
  showAuthor: true,
  searchEngine: 'google',
  enabled: [...DEFAULT_ENABLED],
  pinned: { left: [], right: [] },
  shortcuts: defaultShortcuts(),
  tasks: [],
  note: '',
  intention: { day: '', text: '' },
  focus: {
    mode: 'focus',
    status: 'idle',
    durations: { focus: 25, short: 5, long: 15 },
    history: {},
    volume: 0.6,
    soundWithFocus: true,
  },
  // Guidance sound is optional and off until the user chooses it.
  breathe: { sound: 'off', volume: 0.5 },
  weather: { unit: 'c', locate: 'idle' },
  clockCities: ['London', 'New York', 'Tokyo'],
  hintDismissed: false,
  notifyAsked: false,
  widgetData: {},
  customWidgets: [],
  placements: {},
  screens: [],
  activeScreenId: FIRST_SCREEN_ID,
  screenName: DEFAULT_SCREEN_NAME,
  screenOrder: [FIRST_SCREEN_ID],
  screenTransition: 'slide',
  dock: defaultDock(),
  hotCorners: defaultHotCorners(),
  idle: defaultIdle(),
  customCss: '',
  tabTitle: DEFAULT_TAB_TITLE,
  tabIcon: 'default',
  tabEmoji: DEFAULT_TAB_EMOJI,
  tabGlyph: 'leaf',
  tabTileColor: 'sage',
  tabTitleShowsTimer: true,
  notifyPrefs: { ...DEFAULT_NOTIFY_PREFS },
})

/**
 * Upgrades a persisted workspace written by an older version. Additive only:
 * never drops user content, and unknown fields pass through untouched.
 */
export const migrate = (persisted: unknown, fromVersion: number): Record<string, unknown> => {
  const s = { ...((persisted ?? {}) as Record<string, unknown>) }
  if (fromVersion < 2) {
    // v1 stored a flat list of pinned widgets and a weather city.
    if (Array.isArray(s.pinned)) s.pinned = { left: [], right: s.pinned }
    delete s.weatherCity
    if (Array.isArray(s.shortcuts)) {
      // Default shortcuts now use the site's own icon.
      const defaults = new Set(defaultShortcuts().map((d) => d.id))
      s.shortcuts = (s.shortcuts as Shortcut[]).map((sc) => (defaults.has(sc.id) ? { ...sc, icon: undefined, monogram: undefined } : sc))
    }
  }
  if (fromVersion < 3) {
    // The 'modern' clock typeface (bundled sans) became 'system' (the platform's own font, SF on Apple devices).
    if (s.clockFont === 'modern') s.clockFont = 'system'
  }
  return s
}

/** Turns persisted data into a valid workspace, filling anything missing or malformed from `current`. */
export const mergeWorkspace = (persisted: unknown, current: Workspace): Workspace => sanitizeWorkspace(persisted, current)

export type WorkspaceExport = {
  format: typeof EXPORT_FORMAT
  schemaVersion: number
  exportedAt: string
  data: Workspace
  stash?: StashState
  /** Game room progress (`stilltab:arcade`): bests, XP, achievements, challenge history. Versioned on its own. */
  arcade?: ArcadeState
}

/** `stash` (tab stash sessions) lives outside the workspace; it rides along as its own versioned section. */
export const buildExport = (data: Workspace, now = new Date(), stash?: StashState, arcade?: ArcadeState): WorkspaceExport => ({
  format: EXPORT_FORMAT,
  schemaVersion: WORKSPACE_VERSION,
  exportedAt: now.toISOString(),
  data,
  ...(stash && stash.sessions.length ? { stash } : {}),
  ...(arcade && arcade.plays > 0 ? { arcade } : {}),
})

/** Service-worker helper: the notification preferences inside the raw persisted value, or the defaults if unreadable. */
export const notifyPrefsFromStored = (raw: string | null | undefined): Workspace['notifyPrefs'] => {
  try {
    const parsed = JSON.parse(raw ?? '') as { state?: unknown }
    return mergeWorkspace(parsed.state, createWorkspace()).notifyPrefs
  } catch {
    return { ...DEFAULT_NOTIFY_PREFS }
  }
}
