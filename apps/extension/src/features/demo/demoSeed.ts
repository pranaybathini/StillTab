import {
  createWorkspace,
  PROFILES_KEY,
  profileKey,
  serializeWorkspace,
  type PageShow,
  type ProfileIndex,
  type Screen,
  type Shortcut,
  type Task,
  type WidgetId,
  type Workspace,
} from '@stilltab/core'
import { WORKSPACE_KEY } from '@/shared/platform/storage'

/**
 * The online demo's first visit: instead of one plain default, the visitor finds four profiles, each a different
 * look, and screens with their own widgets and page settings, so swiping and switching show off right away.
 * Written once, through the same keys and format the app itself uses; after that it is the visitor's own data.
 */

const ALL_ON: PageShow = {
  showClock: true,
  showDate: true,
  showGreeting: true,
  showSearch: true,
  showShortcuts: true,
  showQuote: true,
  showAuthor: true,
}

type ScreenSpec = { id: string; name: string; left?: WidgetId[]; right?: WidgetId[]; page?: Partial<PageShow> }

/** The first spec is the active screen (top-level fields); the rest are parked. Every pinned widget is turned on. */
const withScreens = (w: Workspace, specs: ScreenSpec[]): Workspace => {
  const [first, ...rest] = specs
  const pinned = (s: ScreenSpec) => ({ left: s.left ?? [], right: s.right ?? [] })
  const page = (s: ScreenSpec): PageShow => ({ ...ALL_ON, ...s.page })
  const used = specs.flatMap((s) => [...(s.left ?? []), ...(s.right ?? [])])
  const parked: Screen[] = rest.map((s) => ({ id: s.id, name: s.name, pinned: pinned(s), placements: {}, page: page(s) }))
  return {
    ...w,
    ...page(first),
    enabled: [...new Set([...w.enabled, ...used])],
    pinned: pinned(first),
    placements: {},
    screens: parked,
    activeScreenId: first.id,
    screenName: first.name,
    screenOrder: specs.map((s) => s.id),
  }
}

const tasks = (now: number, titles: [string, boolean][]): Task[] =>
  titles.map(([title, done], i) => ({
    id: `demo-t${i}`,
    title,
    done,
    createdAt: now - (i + 1) * 3_600_000,
    ...(done ? { completedAt: now - 600_000 } : {}),
  }))

const link = (id: string, title: string, url: string, icon: string): Shortcut => ({ id, title, url, icon })

/** The demo shows lived-in widgets; a real install starts empty. */
const sample = (now: number) => ({
  tasks: tasks(now, [
    ['Reply to Janu about Saturday', false],
    ['Book flight to Amsterdam', false],
    ['Water the plants', true],
  ]),
  note: 'Gift ideas for Dad — the walking guide to the Lake District, good coffee beans.\n\nThat book Sam mentioned: The Overstory.',
})

const personal = (now: number): Workspace =>
  withScreens({ ...createWorkspace(now), ...sample(now), backgroundId: 'green-hills', hintDismissed: true }, [
    { id: 'demo-home', name: 'Home', left: ['bookmarks'], right: ['tasks', 'weather'] },
    {
      id: 'demo-focus',
      name: 'Focus',
      left: ['breathe'],
      right: ['focus'],
      page: { showDate: false, showGreeting: false, showSearch: false, showShortcuts: false },
    },
    {
      id: 'demo-plan',
      name: 'Plan',
      left: ['notes', 'intention'],
      right: ['clocks', 'gratitude'],
      page: { showShortcuts: false, showQuote: false },
    },
  ])

/** A ready-to-use focus page: timer and tasks are visible beside familiar shortcut tiles. */
const focus = (now: number): Workspace => {
  const base = createWorkspace(now)
  return withScreens(
    {
      ...base,
      ...sample(now),
      name: 'Focus',
      backgroundId: 'still-lake',
      quoteMode: 'off',
      hintDismissed: true,
    },
    [{ id: 'demo-focus-home', name: 'Focus', right: ['focus', 'tasks'] }],
  )
}

const work = (now: number): Workspace => {
  const base = createWorkspace(now)
  return withScreens(
    {
      ...base,
      backgroundId: 'city-dusk',
      accent: 'tide',
      widgetStyle: 'solid',
      clockFace: 'analog',
      analogStyle: 'minimal',
      analogHands: 'tapered',
      layout: 'anchored',
      searchEngine: 'duckduckgo',
      dock: { ...base.dock, position: 'bottom', align: 'left' },
      hintDismissed: true,
      tabEmoji: '💼',
      tabIcon: 'emoji',
      shortcuts: [
        link('w-mail', 'Mail', 'https://mail.google.com', 'mail'),
        link('w-cal', 'Calendar', 'https://calendar.google.com', 'calendar'),
        link('w-docs', 'Docs', 'https://docs.google.com', 'folder'),
        link('w-code', 'GitHub', 'https://github.com', 'code'),
        link('w-chat', 'Slack', 'https://app.slack.com', 'message'),
      ],
      tasks: tasks(now, [
        ['Send the weekly update', false],
        ['Review the launch checklist', false],
        ['Book a room for Thursday', true],
      ]),
      note: 'Agenda for Thursday\n\n1. Launch dates\n2. Hiring\n3. Anything else',
      clockCities: ['San Francisco', 'London', 'Singapore'],
    },
    [
      {
        id: 'demo-desk',
        name: 'Desk',
        left: ['calculator'],
        right: ['tasks'],
        page: { showGreeting: false, showQuote: false },
      },
      {
        id: 'demo-meetings',
        name: 'Meetings',
        left: ['notes'],
        right: ['clocks'],
        page: { showShortcuts: false, showQuote: false },
      },
    ],
  )
}

const ocean = (now: number): Workspace => {
  const base = createWorkspace(now)
  return withScreens(
    {
      ...base,
      backgroundId: 'beach-waves',
      accent: 'mist',
      widgetStyle: 'clear',
      clockFont: 'mono',
      hour12: true,
      layout: 'quiet',
      quoteMode: 'every-tab',
      readability: 0.2,
      focus: { ...base.focus, sound: 'ocean' },
      breathe: { ...base.breathe, sound: 'bells' },
      hintDismissed: true,
      tabEmoji: '🌊',
      tabIcon: 'emoji',
    },
    [
      { id: 'demo-wind', name: 'Wind down', left: ['breathe'], right: ['gratitude'], page: { showSearch: false, showShortcuts: false } },
      { id: 'demo-late', name: 'Late focus', right: ['focus'], page: { showQuote: false, showShortcuts: false } },
    ],
  )
}

const minimal = (now: number): Workspace =>
  withScreens(
    {
      ...createWorkspace(now),
      ...sample(now),
      backgroundId: 'sage',
      appearance: 'light',
      accent: 'dune',
      widgetStyle: 'tinted',
      clockFont: 'editorial',
      quoteMode: 'off',
      hintDismissed: true,
      tabIcon: 'glyph',
    },
    [{ id: 'demo-paper', name: 'Paper', right: ['tasks'], page: { showGreeting: false, showQuote: false, showAuthor: false } }],
  )

const PROFILES: { id: string; name: string; make: (now: number) => Workspace }[] = [
  { id: 'demo-personal', name: 'Personal', make: personal },
  { id: 'demo-focus-profile', name: 'Focus setup', make: focus },
  { id: 'demo-work', name: 'Work', make: work },
  { id: 'demo-ocean', name: 'Ocean', make: ocean },
  { id: 'demo-minimal', name: 'Minimal', make: minimal },
]

const RESTART_KEY = 'stilltab-demo:restart'

/**
 * Bump whenever PROFILES changes: a browser holding data seeded by an older version (or by none) is reset to the
 * new tour on its next visit, so returning visitors see what the demo offers now.
 */
const SEED_VERSION = '6'
const SEED_KEY = 'stilltab:demo:seed'

/**
 * Seeds the demo. Does nothing on a return visit with data from the current seed, unless "Start over" asked for a
 * clean slate. Otherwise everything the demo stored is cleared first. Runs before the store loads, so nothing in
 * this page can write the old data back.
 */
export const seedDemo = (): void => {
  try {
    const ls = window.localStorage
    const restart = window.sessionStorage.getItem(RESTART_KEY) !== null
    window.sessionStorage.removeItem(RESTART_KEY)
    if (!restart && ls.getItem(SEED_KEY) === SEED_VERSION && ls.getItem(WORKSPACE_KEY) !== null) return
    for (const k of Object.keys(ls)) if (k.startsWith('stilltab:')) ls.removeItem(k)
    const now = Date.now()
    const [active, ...parked] = PROFILES
    for (const p of parked) ls.setItem(profileKey(p.id), serializeWorkspace(p.make(now)))
    const index: ProfileIndex = { activeId: active.id, profiles: PROFILES.map((p) => ({ id: p.id, name: p.name, createdAt: now })) }
    ls.setItem(PROFILES_KEY, JSON.stringify(index))
    ls.setItem(WORKSPACE_KEY, serializeWorkspace(active.make(now)))
    ls.setItem(SEED_KEY, SEED_VERSION)
  } catch {
    /* storage unavailable: the demo opens with the plain defaults */
  }
}

/**
 * Start the tour again. Clearing here would race this page's own saves (the live store can write the old
 * workspace back before the reload), so it only leaves a note; the next page load clears and reseeds.
 */
export const restartDemo = (): void => {
  try {
    window.sessionStorage.setItem(RESTART_KEY, '1')
  } catch {
    return
  }
  location.reload()
}
