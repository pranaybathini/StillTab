/** Domain types for the local workspace. No framework or browser imports here. */
import type { MULTI_WIDGETS, WIDGET_ORDER } from './widgets'
import type { WidgetDefinition } from './widgetDefinition'
import type { Placements } from './placement'
import type { WidgetData } from './widgetData'
import type { QuoteMode } from './quotes'
import type { DockSettings } from './dock'
import type { HotCorners } from './hotCorners'
import type { IdleSettings } from './idle'

/** Derived from the catalogue order, so a first-party widget is added in one place (`WIDGET_ORDER`). */
export type FirstPartyId = (typeof WIDGET_ORDER)[number]
/** A user-made widget (`workspace.customWidgets`). Narrow with `isCustomWidgetId`. */
export type CustomWidgetId = `custom:${string}`
/** First-party widgets that can be added more than once (each copy keeps its own data). */
export type MultiWidgetId = (typeof MULTI_WIDGETS)[number]
/** A second (third…) copy of a first-party widget: `embed~k3j9x2`. Narrow with `isInstanceId`. */
export type InstanceWidgetId = `${MultiWidgetId}~${string}`
export type WidgetId = FirstPartyId | CustomWidgetId | InstanceWidgetId

export type Shortcut = {
  id: string
  title: string
  url: string
  /** Optional custom monogram (1–2 characters). Falls back to the title's first letter. */
  monogram?: string
  /**
   * How the tile is drawn: undefined → the site's own icon (auto),
   * 'letter' → a monogram, otherwise a key from the extension's icon set.
   */
  icon?: string
  /** Optional compact image data URI for a user-uploaded icon, stored locally with the shortcut. */
  customIcon?: string
  /** Optional folder name: shortcuts sharing a name are shown together as one folder tile. */
  folder?: string
}

export type Task = {
  id: string
  title: string
  done: boolean
  createdAt: number
  completedAt?: number
}

export type SoundId = 'rain' | 'river' | 'ocean' | 'fire' | 'city' | 'white'
export type FocusMode = 'focus' | 'short' | 'long'

export type FocusState = {
  mode: FocusMode
  status: 'idle' | 'running' | 'paused'
  /** Epoch ms when the current run ends (while running). */
  endsAt?: number
  /** Remaining ms captured on pause. */
  remainingMs?: number
  taskId?: string
  /** Length of the current run in ms (lets the user change a running session's time). */
  plannedMs?: number
  /** Default length of each mode, in minutes. */
  durations: Record<FocusMode, number>
  /** Ambient sound for focus sessions. */
  sound?: SoundId
  volume: number // 0–1
  /** Start and stop the sound with the timer. */
  soundWithFocus: boolean
  /** yyyy-mm-dd → completed focus sessions */
  history: Record<string, number>
}

export type Appearance = 'auto' | 'light' | 'dark'
export type Accent = 'lichen' | 'tide' | 'dune' | 'heather' | 'mist'
/** How widget panels sit over the photo. */
export type WidgetStyle = 'glass' | 'clear' | 'solid' | 'tinted'
export const CLOCK_FONTS = ['system', 'soft', 'editorial', 'rounded', 'geometric', 'condensed', 'mono', 'display'] as const
export type ClockFont = (typeof CLOCK_FONTS)[number]
export type ClockFace = 'digital' | 'analog'
export const ANALOG_STYLES = ['minimal', 'classic', 'roman', 'dots'] as const
export type AnalogStyle = (typeof ANALOG_STYLES)[number]
export const ANALOG_HANDS = ['slim', 'bold', 'tapered'] as const
export type AnalogHands = (typeof ANALOG_HANDS)[number]
export type Layout = 'centered' | 'anchored' | 'quiet'
export type SearchEngine = 'google' | 'duckduckgo' | 'bing' | 'ecosia'

export type PinSide = 'left' | 'right'
export type Pinned = Record<PinSide, WidgetId[]>

/** A parked (inactive) screen of widgets. The active screen's data is the workspace's own `pinned`/`placements`. */
/** What is on the page. Per screen: the top-level fields of the workspace describe the active screen. */
export type PageShow = {
  showClock: boolean
  showDate: boolean
  showGreeting: boolean
  showSearch: boolean
  showShortcuts: boolean
  showQuote: boolean
  showAuthor: boolean
}
/** `page` is absent on screens saved before per-screen settings; they inherit the active screen's. */
export type Screen = { id: string; name: string; pinned: Pinned; placements: Placements; page?: PageShow }

export type WeatherPlace = { name: string; lat: number; lon: number; source: 'auto' | 'manual' | 'device' }
export type WeatherDay = { date: string; code: number; high: number; low: number }
export type WeatherData = {
  fetchedAt: number
  lat: number
  lon: number
  temp: number
  code: number
  isDay: boolean
  high: number
  low: number
  days: WeatherDay[]
  unit: 'c' | 'f'
}
export type WeatherState = {
  place?: WeatherPlace
  data?: WeatherData
  unit: 'c' | 'f'
  /** 'denied' once the browser refuses location, so we stop asking. */
  locate: 'idle' | 'pending' | 'denied' | 'unavailable'
}

export type BreatheSound = 'off' | 'tone' | 'bells' | 'both'
export type BreatheSettings = { sound: BreatheSound; volume: number } // volume 0–1

import type { TabGlyph, TabTileColor } from './tabAppearance'
export type ScreenTransition = 'slide' | 'fade' | 'zoom' | 'none'
export type TabIcon = 'default' | 'glyph' | 'emoji' | 'letter' | 'clock'
/** Which session-end notifications to show, and optional own wording (empty = default). */
export type NotifyPrefs = { focusDone: boolean; breakDone: boolean; focusMessage: string; breakMessage: string }

/** Everything the user owns, in one versioned shape. The UI and the persisted file share it. */
export type Workspace = {
  // personalisation
  name: string
  backgroundId: string
  readability: number // extra overlay 0–0.4 on top of the photo's own tuning
  blur: number // background blur in px, 0–24
  appearance: Appearance
  accent: Accent
  widgetStyle: WidgetStyle
  quietShowClock: boolean
  quietSoundButton: boolean // a focus sound control on the Quiet page
  quietSound: SoundId
  glassEffects: boolean // off: no blur or sheen anywhere, just thin outlines
  glassOpacity: number // how opaque glass widgets are, 0.3–1
  barOpacity: number // search and dock tint, 0–1
  shortcutOpacity: number // shortcut tile background opacity, 0.1–1
  shortcutColor: string // shortcut tile background, #RRGGBB
  showShortcutAdd: boolean
  showGameRoom: boolean
  backgroundSound: boolean // play the sound of a video background (off by default)
  clockFont: ClockFont
  clockFace: ClockFace
  analogStyle: AnalogStyle
  analogHands: AnalogHands
  analogSeconds: boolean
  analogSweep: boolean // seconds hand glides instead of ticking
  quoteMode: QuoteMode
  layout: Layout
  quietClock: { x: number; y: number }
  quietDock: DockSettings
  hour12: boolean
  showDate: boolean
  showClock: boolean
  showGreeting: boolean
  showSearch: boolean
  showShortcuts: boolean
  showQuote: boolean
  showAuthor: boolean
  /** Widgets keep clear of the clock, search and shortcuts. Off: they may go anywhere except the top bar and dock. */
  keepClockClear: boolean
  searchEngine: SearchEngine
  // widgets
  enabled: WidgetId[]
  pinned: Pinned
  // content
  shortcuts: Shortcut[]
  tasks: Task[]
  note: string
  intention: { day: string; text: string }
  focus: FocusState
  breathe: BreatheSettings
  weather: WeatherState
  clockCities: string[]
  hintDismissed: boolean
  /** The user has been asked for the optional notifications permission. */
  notifyAsked: boolean
  /** Data of declarative widgets, by widget id then field. See `widgetData.ts`. */
  widgetData: WidgetData
  /** Widgets the user built without code (max 8). Always validated through the widget definition schema. */
  customWidgets: WidgetDefinition[]
  /** Widgets the user has placed freely on the canvas. Pinned widgets without one stay in their column. */
  placements: Placements
  /** Screens (pages of widgets). `pinned`/`placements` above always describe the ACTIVE screen; the others are parked here. See `screens.ts`. */
  screens: Screen[]
  activeScreenId: string
  screenName: string
  /** Order of all screens (active and parked) by id. */
  screenOrder: string[]
  /** How the page changes when you swipe to another screen. */
  screenTransition: ScreenTransition
  /** Where the widget dock sits and whether it hides until the pointer nears its edge. */
  dock: DockSettings
  /** Action fired by resting the pointer in each screen corner. */
  hotCorners: HotCorners
  /** Calm mode entered after a while without input (`minutes` 0 = off). */
  idle: IdleSettings
  /** Stylesheet written by the user; always stored sanitized (see `css.ts`). */
  customCss: string
  /** Browser tab title and icon for the new tab. */
  tabTitle: string
  tabIcon: TabIcon
  tabEmoji: string
  /** Which curated glyph (TAB_GLYPHS) and tile colour (TAB_TILE_COLORS) the `glyph` icon uses. */
  tabGlyph: TabGlyph
  tabTileColor: TabTileColor
  /** Append the focus countdown to the tab title while a session runs. */
  tabTitleShowsTimer: boolean
  notifyPrefs: NotifyPrefs
}
