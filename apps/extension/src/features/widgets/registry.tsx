import { useMemo, type ComponentType } from 'react'
import {
  Archive,
  Bookmark,
  Globe,
  Clock4,
  Calculator,
  KeyRound,
  Scale,
  CalendarCheck2,
  CalendarDays,
  SquareCheckBig,
  Feather,
  Globe2,
  Heart,
  Hourglass,
  ListTodo,
  Timer,
  Wind,
  CloudSun,
  type LucideIcon,
} from 'lucide-react'
import {
  WIDGET_ORDER,
  baseOf,
  isCustomWidgetId,
  isFirstPartyId,
  isInstanceId,
  readWidgetData,
  type FirstPartyId,
  type widgetDefinition as wd,
  type WidgetId,
  ICON_SIZE,
} from '@stilltab/core'
import { useWorkspace } from '@/state/store'
import { customIcon } from '@/features/widgets/builder/icons'
import { CalendarWidget } from '@/features/widgets/calendar/CalendarWidget'
import { TodoistWidget } from '@/features/widgets/todoist/TodoistWidget'
import { BreatheWidget } from '@/features/widgets/breathe/BreatheWidget'
import { ClocksWidget } from '@/features/widgets/clocks/ClocksWidget'
import { FocusWidget } from '@/features/widgets/focus/FocusWidget'
import { countdownDefinition } from '@/features/widgets/countdown/definition'
import { gratitudeDefinition } from '@/features/widgets/gratitude/definition'
import { intentionDefinition } from '@/features/widgets/intention/definition'
import { notesDefinition } from '@/features/widgets/notes/definition'
import { defineFirstParty } from '@/features/widgets/runtime/defineFirstParty'
import { TasksWidget } from '@/features/widgets/tasks/TasksWidget'
import { StashWidget } from '@/features/widgets/stash/StashWidget'
import { BookmarksWidget } from '@/features/widgets/bookmarks/BookmarksWidget'
import { EmbedWidget } from '@/features/widgets/tools/EmbedWidget'
import { TimeTrackerWidget } from '@/features/widgets/tools/TimeTrackerWidget'
import { CalculatorWidget } from '@/features/widgets/tools/CalculatorWidget'
import { ConverterWidget } from '@/features/widgets/tools/ConverterWidget'
import { PasswordWidget } from '@/features/widgets/tools/PasswordWidget'
import { WeatherWidget } from '@/features/widgets/weather/WeatherWidget'

export type WidgetDef = {
  id: WidgetId
  title: string
  description: string
  icon: LucideIcon
  Component: ComponentType
  /** Smallest size it can be resized to on the page, when its content needs more than the shared minimum. */
  minSize?: { w?: number; h?: number }
  /** A height to use until the widget is resized, for widgets that fill their space instead of growing with content. */
  defaultHeight?: number
}

/**
 * The first-party widget catalogue. Every widget — and later, every
 * community definition — is described the same way, so the dock, the
 * pinned column and Studio never special-case a widget.
 */
export const WIDGETS: Record<FirstPartyId, WidgetDef> = {
  tasks: { id: 'tasks', title: 'Tasks', description: 'A short list for today', icon: ListTodo, Component: TasksWidget },
  focus: {
    id: 'focus',
    title: 'Focus',
    description: 'Pomodoro timer, optional ambience and a weekly session chart',
    icon: Timer,
    Component: FocusWidget,
  },
  breathe: { id: 'breathe', title: 'Breathe', description: 'A minute of guided breathing', icon: Wind, Component: BreatheWidget },
  // Declarative widgets: definition + icon + where their data lives in the workspace.
  notes: defineFirstParty(notesDefinition, Feather, { body: 'note' }),
  intention: defineFirstParty(intentionDefinition, CalendarCheck2, { text: 'intention' }),
  // Stored in the per-widget bucket: no binding, no workspace key.
  gratitude: defineFirstParty(gratitudeDefinition, Heart),
  countdown: defineFirstParty(countdownDefinition, Hourglass),
  clocks: { id: 'clocks', title: 'World clocks', description: 'The time where your people are', icon: Globe2, Component: ClocksWidget },
  calendar: {
    id: 'calendar',
    title: 'Calendar',
    description: 'Upcoming events from an iCal link',
    icon: CalendarDays,
    Component: CalendarWidget,
  },
  todoist: {
    id: 'todoist',
    title: 'Todoist',
    description: 'Today’s tasks from your Todoist',
    icon: SquareCheckBig,
    Component: TodoistWidget,
  },
  bookmarks: {
    minSize: { w: 260, h: 240 },
    defaultHeight: 440,
    id: 'bookmarks',
    title: 'Bookmarks',
    description: 'Search and open your bookmarks',
    icon: Bookmark,
    Component: BookmarksWidget,
  },
  timetracker: {
    minSize: { w: 260, h: 180 },
    id: 'timetracker',
    title: 'Time tracker',
    description: 'See where your hours go',
    icon: Clock4,
    Component: TimeTrackerWidget,
  },
  embed: {
    id: 'embed',
    title: 'Website',
    description: 'A site, live on the page or as a shortcut tile',
    icon: Globe,
    Component: EmbedWidget,
  },
  calculator: {
    minSize: { w: 260, h: 420 },
    id: 'calculator',
    title: 'Calculator',
    description: 'Quick sums, right on the page',
    icon: Calculator,
    Component: CalculatorWidget,
  },
  converter: {
    minSize: { w: 280, h: 320 },
    id: 'converter',
    title: 'Converter',
    description: 'Length, weight, temperature and more',
    icon: Scale,
    Component: ConverterWidget,
  },
  password: {
    minSize: { w: 260, h: 380 },
    id: 'password',
    title: 'Password',
    description: 'Generate a strong password, offline',
    icon: KeyRound,
    Component: PasswordWidget,
  },
  stash: {
    id: 'stash',
    title: 'Tab stash',
    description: 'Save open tabs as a named session, then reopen them later from the dock',
    icon: Archive,
    Component: StashWidget,
  },
  weather: { id: 'weather', title: 'Weather', description: 'Today and the next few days', icon: CloudSun, Component: WeatherWidget },
}

/** A user-built widget as a registry entry. Cached per definition so its component keeps its identity (and the user's typing) between renders. */
const customCache = new WeakMap<object, WidgetDef>()
const customEntry = (def: wd.WidgetDefinition): WidgetDef => {
  let hit = customCache.get(def)
  if (!hit) {
    hit = { ...defineFirstParty(def, customIcon(def.icon)), description: def.description || 'Your own widget' }
    customCache.set(def, hit)
  }
  return hit
}

export type WidgetCatalogue = {
  /** Every widget id in display order: first-party, then custom. */
  ids: WidgetId[]
  /** The entry for an id; undefined for a custom widget that was deleted. */
  get: (id: WidgetId) => WidgetDef | undefined
}

/** First-party widgets plus the user's own (`workspace.customWidgets`). */
export function useWidgetCatalogue(): WidgetCatalogue {
  const custom = useWorkspace((s) => s.customWidgets)
  // Copies may carry their own name (a Website widget): one stable string, so unrelated data writes do not re-render.
  const names = useWorkspace((s) =>
    JSON.stringify(s.enabled.filter(isInstanceId).map((id) => [id, readWidgetData(s.widgetData, id, 'title')])),
  )
  return useMemo(() => {
    const entries = new Map<string, WidgetDef>(custom.map((d) => [d.id, customEntry(d)]))
    const titles = new Map<string, unknown>(JSON.parse(names) as [string, unknown][])
    const copies = new Map<string, WidgetDef>()
    const get = (id: WidgetId): WidgetDef | undefined => {
      if (isFirstPartyId(id)) return WIDGETS[id]
      if (!isInstanceId(id)) return entries.get(id)
      let hit = copies.get(id)
      if (!hit) {
        const base = WIDGETS[baseOf(id) as FirstPartyId]
        const t = titles.get(id)
        hit = { ...base, id, title: typeof t === 'string' && t.trim() ? t.trim() : base.title }
        copies.set(id, hit)
      }
      return hit
    }
    return { ids: [...WIDGET_ORDER, ...custom.map((d) => d.id).filter(isCustomWidgetId)], get }
  }, [custom, names])
}

/** The smallest size a widget may be resized to (copies share their widget's). */
export const minSizeOf = (id: WidgetId) => {
  const base = baseOf(id)
  if (!isFirstPartyId(base)) return undefined
  // A Website shrinks all the way to its icon.
  if (base === 'embed') return { w: ICON_SIZE, h: ICON_SIZE }
  return WIDGETS[base].minSize
}

export const defaultHeightOf = (id: WidgetId) => {
  const base = baseOf(id)
  return isFirstPartyId(base) ? (WIDGETS[base] as { defaultHeight?: number }).defaultHeight : undefined
}
