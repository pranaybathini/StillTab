/**
 * Free and Pro. One list, read by the extension (badges, limits) and the website (pricing, comparison), so the two
 * never disagree. Prices here are for display only: Paddle holds the real prices and taxes.
 *
 * While EARLY_ACCESS is on, every Pro feature is open to everyone and only labelled "Pro". Turn it off when billing
 * launches; nothing that is free today (see the "free" column) may ever move behind Pro.
 */
export type PlanTier = 'free' | 'pro'

export const EARLY_ACCESS = true

/**
 * Whether paid plans exist at all. Off for the free launch: no Pro labels, account linking, pricing, sign-in or
 * checkout anywhere. The code stays for later. Before turning it on: only new things may become Pro, and the
 * privacy, terms, refunds and security pages and the store listing must describe accounts and payments again.
 */
export const PAID_PLANS: boolean = false

export const PRICES = { monthly: 2.99, yearly: 19.99, lifetime: 49, currency: 'USD' } as const

/** What the free plan includes where Pro removes a limit. */
export const FREE_LIMITS = {
  screens: 2,
  profiles: 1,
  /** Copies of a widget that can be added more than once (Notes, Countdown, World clocks...). */
  copiesPerWidget: 1,
  websites: 3,
  calendars: 1,
  themes: ['Calm', 'Paper'] as readonly string[],
  widgetStyles: ['glass', 'solid'] as readonly string[],
  games: ['sudoku', 'word', '2048', 'snake', 'ttt'] as readonly string[],
  sounds: ['rain', 'white'] as readonly string[],
} as const

export type PlanRow = { label: string; free: string | boolean; pro: string | boolean }
export type PlanGroup = { group: string; rows: PlanRow[] }

export const PLAN_FEATURES: PlanGroup[] = [
  {
    group: 'Your new tab',
    rows: [
      { label: 'Clock, date, greeting and quotes', free: true, pro: true },
      { label: 'Search with your browser’s own engine', free: true, pro: true },
      { label: 'Shortcuts and folders', free: true, pro: true },
      { label: 'Free layout: place and size widgets anywhere', free: true, pro: true },
      { label: 'Screens to swipe between', free: '2', pro: 'Up to 5' },
      { label: 'Profiles (work, home)', free: '1', pro: 'Several' },
    ],
  },
  {
    group: 'Widgets and tools',
    rows: [
      { label: 'Tasks, notes, focus timer, breathing, weather, world clocks and more', free: true, pro: true },
      { label: 'Calculator, converter, password, bookmarks, tab stash', free: true, pro: true },
      { label: 'Copies of the same widget', free: 'One each', pro: 'As many as you like' },
      { label: 'Website widgets', free: '3', pro: 'Unlimited' },
      { label: 'Calendar feeds', free: '1', pro: 'Several' },
      { label: 'Todoist', free: true, pro: true },
    ],
  },
  {
    group: 'Look and sound',
    rows: [
      { label: 'Bundled photos, your own photo or video, daily photo', free: 'Starter set', pro: 'Full library, videos, live scenes' },
      { label: 'Themes', free: 'Calm, Paper', pro: 'All themes' },
      { label: 'Widget styles', free: 'Glass, Solid', pro: 'Glass, Clear, Solid, Tinted' },
      { label: 'Focus sounds', free: 'Rain, white noise', pro: 'Every soundscape' },
      { label: 'Custom CSS', free: false, pro: true },
    ],
  },
  {
    group: 'Game room',
    rows: [
      { label: 'Daily Sudoku and daily word', free: true, pro: true },
      { label: 'Games', free: '2048, Snake, Tic-tac-toe', pro: 'Every game, and new ones as they ship' },
    ],
  },
  {
    group: 'Your data',
    rows: [
      { label: 'Stored on your device, no account needed', free: true, pro: true },
      { label: 'Backups, snapshots, export and import', free: true, pro: true },
      { label: 'Sync through your own Chrome account', free: true, pro: true },
    ],
  },
]

/** Free features that must never be gated (PRD §7). Checked by a test against PLAN_FEATURES. */
export const NEVER_GATED = [
  'Backups, snapshots, export and import',
  'Stored on your device, no account needed',
  'Tasks, notes, focus timer, breathing, weather, world clocks and more',
]

export type ProFeature =
  'screens' | 'profiles' | 'copies' | 'websites' | 'calendars' | 'theme' | 'widgetStyle' | 'game' | 'sound' | 'customCss' | 'background'

/** Whether a plan may use a feature right now. In early access everything is open. */
export const canUse = (plan: PlanTier, _feature: ProFeature, earlyAccess: boolean = EARLY_ACCESS): boolean => earlyAccess || plan === 'pro'

/** True when the free plan would not include this (for "Pro" labels). */
export const isProOnly = (feature: ProFeature, value?: string | number): boolean => {
  switch (feature) {
    case 'theme':
      return typeof value === 'string' && !FREE_LIMITS.themes.includes(value)
    case 'widgetStyle':
      return typeof value === 'string' && !FREE_LIMITS.widgetStyles.includes(value)
    case 'game':
      return typeof value === 'string' && !FREE_LIMITS.games.includes(value)
    case 'sound':
      return typeof value === 'string' && !FREE_LIMITS.sounds.includes(value)
    case 'screens':
      return typeof value === 'number' && value > FREE_LIMITS.screens
    case 'customCss':
      return true
    default:
      return false
  }
}
