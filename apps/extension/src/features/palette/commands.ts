import {
  ArrowUpRight,
  Archive,
  Bookmark,
  Calculator,
  Clock,
  EyeOff,
  Globe,
  Layers,
  ListPlus,
  Monitor,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sun,
  Timer,
  User,
  Wind,
  Minus,
} from 'lucide-react'
import { allPinned, hostOf, normaliseUrl, palette, type Shortcut, type WidgetId, type Workspace } from '@stilltab/core'
import type { Link } from '@/shared/platform/browserLinks'
import { browserSearch, hasBrowserSearch } from '@/shared/platform/search'
import { useToast } from '@/shared/toast/toastStore'
import { useWorkspace } from '@/state/store'
import { screenActions } from '@/features/screens/screenActions'
import type { StudioTab } from '@/features/studio/Studio'
import type { WidgetCatalogue } from '@/features/widgets/registry'
import type { PaletteHost, PaletteItem } from './types'

export type Ctx = {
  host: PaletteHost
  state: Pick<Workspace, 'shortcuts' | 'enabled' | 'pinned' | 'focus' | 'screens' | 'screenOrder' | 'activeScreenId' | 'screenName'>
  catalogue: WidgetCatalogue
  dark: boolean
  profiles: { id: string; name: string; active: boolean }[]
  switchProfile: (id: string) => void
  bangs: palette.Bang[]
  saveBangs: (b: palette.Bang[]) => void
  custom: palette.Bang[]
}

const toast = (message: string) => useToast.getState().show({ message })
const go = (url: string) => window.location.assign(url)

const STUDIO: { tab: StudioTab; title: string; keywords: string }[] = [
  { tab: 'background', title: 'Customise: Photo', keywords: 'background wallpaper picture colour live video' },
  { tab: 'appearance', title: 'Customise: Style', keywords: 'theme accent font clock dark light appearance' },
  { tab: 'layout', title: 'Customise: Layout', keywords: 'search shortcuts greeting quote page show hide dock' },
  { tab: 'profiles', title: 'Customise: Profiles and screens', keywords: 'profile screen switch swipe' },
  { tab: 'advanced', title: 'Customise: More', keywords: 'css tab title icon notifications idle hot corners backup' },
]

/** Everything that can be searched without a query: actions, shortcuts, widgets, screens, profiles, Studio sections. */
export function staticItems(c: Ctx): PaletteItem[] {
  const s = useWorkspace.getState
  const items: PaletteItem[] = []
  const act = (id: string, title: string, icon: PaletteItem['icon'], run: () => void, keywords = '', hint?: string) =>
    items.push({ id: `action:${id}`, title, icon, run, keywords, hint, group: 'Actions', remember: true })

  act(
    'theme',
    c.dark ? 'Switch to light theme' : 'Switch to dark theme',
    c.dark ? Sun : Moon,
    () => s().set('appearance', c.dark ? 'light' : 'dark'),
    'toggle dark light mode appearance',
  )
  items.push({
    id: 'action:tab-session',
    title: 'Save or reopen a tab session',
    detail: 'Save this window’s open tabs, then restore them later from Tab stash.',
    keywords: 'tabs stash session save window reopen restore close browser',
    icon: Archive,
    group: 'Actions',
    remember: true,
    run: () => {
      if (!s().enabled.includes('stash')) s().toggleWidget('stash')
      c.host.openWidget('stash')
    },
  })
  const f = c.state.focus
  if (f.status === 'idle') act('focus-start', 'Start focus timer', Timer, () => s().startFocus(), 'pomodoro focus work timer begin')
  if (f.status === 'running') act('focus-pause', 'Pause focus timer', Pause, () => s().pauseFocus(), 'pomodoro')
  if (f.status === 'paused') act('focus-resume', 'Resume focus timer', Play, () => s().resumeFocus(), 'pomodoro continue')
  if (f.status !== 'idle') act('focus-stop', 'Stop focus timer', RotateCcw, () => s().resetFocus(), 'pomodoro end cancel reset')
  act(
    'breathe',
    'Start a breathing session',
    Wind,
    () => {
      if (!s().enabled.includes('breathe')) s().toggleWidget('breathe')
      c.host.openWidget('breathe')
    },
    'breathe breathing calm relax',
  )
  act('quiet', 'Quiet mode', EyeOff, c.host.quietNow, 'hide calm minimal distraction free')
  act('screensaver', 'Screensaver now', Monitor, c.host.screensaverNow, 'sleep idle calm')
  act('new-screen', 'New screen', Plus, () => screenActions.add(), 'page add')

  for (const sc of c.state.shortcuts as Shortcut[]) {
    items.push({
      id: `shortcut:${sc.id}`,
      title: sc.title,
      keywords: hostOf(sc.url),
      icon: ArrowUpRight,
      hint: hostOf(sc.url),
      group: 'Shortcuts',
      run: () => go(sc.url),
      remember: true,
    })
  }

  const pinned = allPinned(c.state.pinned)
  for (const id of c.catalogue.ids) {
    const def = c.catalogue.get(id)
    if (!def) continue
    const on = c.state.enabled.includes(id)
    const Icon = def.icon
    const open = () => openOrFocus(id, c)
    if (on) {
      items.push({
        id: `widget:open:${id}`,
        title: `Open ${def.title}`,
        keywords: `${def.description} widget focus`,
        icon: Icon,
        group: 'Widgets',
        run: open,
        remember: true,
      })
      items.push({
        id: `widget:remove:${id}`,
        title: `Remove ${def.title}`,
        keywords: 'widget turn off hide',
        icon: Minus,
        group: 'Widgets',
        run: () => s().toggleWidget(id),
        hint: pinned.includes(id) ? 'on page' : 'in dock',
      })
    } else {
      items.push({
        id: `widget:add:${id}`,
        title: `Add ${def.title}`,
        keywords: `${def.description} widget turn on`,
        icon: Icon,
        group: 'Widgets',
        run: () => {
          s().toggleWidget(id)
          if (id !== 'weather') c.host.openWidget(id)
        },
        remember: true,
      })
    }
  }

  for (const sc of c.state.screenOrder.length > 1 ? screenRows(c) : []) {
    items.push({
      id: `screen:${sc.id}`,
      title: `Go to screen: ${sc.name}`,
      keywords: 'screen page',
      icon: Layers,
      group: 'Screens',
      run: () => screenActions.activate(sc.id),
      hint: sc.active ? 'current' : undefined,
      remember: true,
    })
  }
  for (const p of c.profiles) {
    items.push({
      id: `profile:${p.id}`,
      title: `Switch profile: ${p.name}`,
      keywords: 'profile',
      icon: User,
      group: 'Profiles',
      run: () => c.switchProfile(p.id),
      hint: p.active ? 'current' : undefined,
    })
  }
  for (const st of STUDIO) {
    items.push({
      id: `studio:${st.tab}`,
      title: st.title,
      keywords: `settings ${st.keywords}`,
      icon: SlidersHorizontal,
      group: 'Customise',
      run: () => c.host.openStudio(st.tab),
      remember: true,
    })
  }
  return items
}

const screenRows = (c: Ctx) => {
  const names = new Map<string, string>([
    [c.state.activeScreenId, c.state.screenName],
    ...c.state.screens.map((x) => [x.id, x.name] as const),
  ])
  return c.state.screenOrder.flatMap((id) =>
    names.has(id) ? [{ id, name: names.get(id) as string, active: id === c.state.activeScreenId }] : [],
  )
}

/** A pinned widget is focused where it sits on the page; any other enabled widget opens from the dock. */
function openOrFocus(id: WidgetId, c: Ctx) {
  if (id === 'weather') return c.host.openWeather()
  if (c.host.canvasOn && allPinned(useWorkspace.getState().pinned).includes(id)) {
    const el = document.querySelector<HTMLElement>(`[data-widget="${CSS.escape(id)}"]`)
    const grip = el?.querySelector<HTMLElement>('[data-grip]') ?? el
    if (grip) {
      grip.focus({ preventScroll: true })
      return
    }
  }
  c.host.openWidget(id)
}

export const linkItems = (links: Link[], group: PaletteItem['group'] = 'Your links'): PaletteItem[] =>
  links.map((l) => ({
    id: `link:${l.url}`,
    title: l.title,
    keywords: l.url,
    icon: Bookmark,
    hint: hostOf(l.url),
    group,
    run: () => go(l.url),
    remember: true,
  }))

const looksLikeUrl = (q: string) => /^\S+\.[a-z]{2,}(\/\S*)?$/i.test(q) || /^https?:\/\//i.test(q)

/** Rows that depend on the exact text typed: answers, quick add, bangs, a site address, and the web search fallback. Not ranked. */
export function queryItems(query: string, c: Ctx): { head: PaletteItem[]; tail: PaletteItem[] } {
  const q = query.trim()
  const head: PaletteItem[] = []
  const tail: PaletteItem[] = []
  if (!q) return { head, tail }

  const answer = palette.quickAnswer(q)
  if (answer) {
    head.push({
      id: 'answer',
      title: `= ${answer.text}`,
      keywords: '',
      icon: Calculator,
      hint: 'Enter to copy',
      group: 'Answer',
      detail: answer.detail,
      run: () =>
        void navigator.clipboard
          ?.writeText(answer.text)
          .then(() => toast('Copied'))
          .catch(() => toast(answer.text)),
    })
  }

  const taskTitle = palette.parseQuickTask(q)
  if (taskTitle) {
    head.push({
      id: 'quick-task',
      title: `Add task: ${taskTitle}`,
      icon: ListPlus,
      group: 'Quick',
      hint: 'Enter to add',
      run: () => {
        const s = useWorkspace.getState()
        if (!s.enabled.includes('tasks')) s.toggleWidget('tasks')
        useWorkspace.getState().addTask(taskTitle)
        toast('Task added')
      },
    })
  }

  const cmd = palette.parseBangCommand(q)
  if (cmd?.kind === 'add') {
    head.push({
      id: 'bang-add',
      title: `Save bang !${cmd.bang.trigger} for ${cmd.bang.name}`,
      icon: Plus,
      group: 'Quick',
      hint: 'Enter to save',
      run: () => {
        c.saveBangs([cmd.bang, ...c.custom.filter((b) => b.trigger !== cmd.bang.trigger)].slice(0, palette.MAX_CUSTOM_BANGS))
        toast(`Saved !${cmd.bang.trigger}`)
      },
    })
  } else if (cmd?.kind === 'remove') {
    const has = c.custom.some((b) => b.trigger === cmd.trigger)
    head.push({
      id: 'bang-remove',
      title: has ? `Remove your bang !${cmd.trigger}` : `!${cmd.trigger} is not one of your bangs`,
      icon: Minus,
      group: 'Quick',
      run: () => {
        if (has) c.saveBangs(c.custom.filter((b) => b.trigger !== cmd.trigger))
        toast(has ? `Removed !${cmd.trigger}` : 'Only bangs you added can be removed')
      },
    })
  } else if (cmd?.kind === 'invalid') {
    head.push({ id: 'bang-invalid', title: cmd.reason, icon: Search, group: 'Quick', run: () => toast(cmd.reason) })
  }

  const bang = palette.parseBang(q, c.bangs)
  if (bang) {
    const url = bang.text ? palette.bangUrl(bang.bang, bang.text) : new URL(bang.bang.url.replace(/\{q\}/g, '')).origin
    head.push({
      id: `bang:${bang.bang.trigger}`,
      icon: Globe,
      group: 'Quick',
      hint: `!${bang.bang.trigger}`,
      run: () => go(url),
      title: bang.text ? `Search ${bang.bang.name} for "${bang.text}"` : `Open ${bang.bang.name}`,
    })
  } else {
    for (const b of palette.suggestBangs(q, c.bangs).slice(0, 5)) {
      head.push({
        id: `bang-hint:${b.trigger}`,
        title: `!${b.trigger}  ${b.name}`,
        icon: Globe,
        group: 'Quick',
        hint: 'Tab or Enter',
        fill: `!${b.trigger} `,
      })
    }
  }

  if (looksLikeUrl(q)) {
    const href = normaliseUrl(q)
    if (href) head.push({ id: 'url', title: `Go to ${hostOf(href)}`, icon: ArrowUpRight, group: 'Quick', run: () => go(href) })
  }

  // The web, last. Through the browser's own default search where there is one.
  if (!bang && !cmd) {
    tail.push({
      id: 'web-search',
      title: `Search the web for "${q}"`,
      icon: Search,
      group: 'Web',
      hint: 'Enter',
      run: () =>
        hasBrowserSearch()
          ? void browserSearch(q)
          : go(palette.bangUrl(c.bangs.find((b) => b.trigger === 'g') ?? palette.DEFAULT_BANGS[0], q)),
    })
  }
  return { head, tail }
}

export const permissionItem = (request: () => void): PaletteItem => ({
  id: 'links-permission',
  group: 'Your links',
  icon: Clock,
  title: 'Search your bookmarks and top sites',
  detail: 'Chrome will ask to read them. Read only while this is open; never stored or sent.',
  hint: 'Allow',
  stay: request,
})
