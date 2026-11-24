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
  isCustomWidgetId,
  isFirstPartyId,
  type FirstPartyId,
  type widgetDefinition as wd,
  type WidgetId,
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
import { BookmarksWidget } from '@/features/widgets/tools/BookmarksWidget'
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
}

/**
 * The first-party widget catalogue. Every widget — and later, every
 * community definition — is described the same way, so the dock, the
 * pinned column and Studio never special-case a widget.
 */
export const WIDGETS: Record<FirstPartyId, WidgetDef> = {
  tasks: { id: 'tasks', title: 'Tasks', description: 'A short list for today', icon: ListTodo, Component: TasksWidget },
  focus: { id: 'focus', title: 'Focus', description: 'A gentle Pomodoro timer', icon: Timer, Component: FocusWidget },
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
  bookmarks: { id: 'bookmarks', title: 'Bookmarks', description: 'Search and open your bookmarks', icon: Bookmark, Component: BookmarksWidget },
  timetracker: { id: 'timetracker', title: 'Time tracker', description: 'See where your hours go', icon: Clock4, Component: TimeTrackerWidget },
  embed: { id: 'embed', title: 'Web page', description: 'Show one web page in a widget', icon: Globe, Component: EmbedWidget },
  calculator: { id: 'calculator', title: 'Calculator', description: 'Quick sums, right on the page', icon: Calculator, Component: CalculatorWidget },
  converter: { id: 'converter', title: 'Converter', description: 'Length, weight, temperature and more', icon: Scale, Component: ConverterWidget },
  password: { id: 'password', title: 'Password', description: 'Generate a strong password, offline', icon: KeyRound, Component: PasswordWidget },
  stash: {
    id: 'stash',
    title: 'Tab stash',
    description: 'Save this window’s tabs as a session and reopen them later',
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
  return useMemo(() => {
    const entries = new Map<string, WidgetDef>(custom.map((d) => [d.id, customEntry(d)]))
    return {
      ids: [...WIDGET_ORDER, ...custom.map((d) => d.id).filter(isCustomWidgetId)],
      get: (id) => (isFirstPartyId(id) ? WIDGETS[id] : entries.get(id)),
    }
  }, [custom])
}
