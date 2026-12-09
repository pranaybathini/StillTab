import type { LucideIcon } from 'lucide-react'
import type { WidgetId } from '@stilltab/core'
import type { StudioTab } from '@/features/studio/Studio'

/** What the palette may ask the page to do. The app root owns that state, so it hands these in. */
export type PaletteHost = {
  openStudio: (tab?: StudioTab) => void
  openWidget: (id: WidgetId) => void
  openWeather: () => void
  quietNow: () => void
  screensaverNow: () => void
  /** True on wide screens, where pinned widgets sit on the page (and can be focused there). */
  canvasOn: boolean
}

export const GROUPS = [
  'Answer',
  'Quick',
  'Recent',
  'Actions',
  'Shortcuts',
  'Widgets',
  'Screens',
  'Profiles',
  'Customise',
  'Your links',
  'Web',
] as const
export type Group = (typeof GROUPS)[number]

export type PaletteItem = {
  id: string
  title: string
  keywords?: string
  group: Group
  icon: LucideIcon
  /** Right-aligned hint, e.g. the host of a link or "Enter to copy". */
  hint?: string
  /** A second line (used for the permission prompt). */
  detail?: string
  /** Runs on Enter or click, after the palette has closed. */
  run?: () => void
  /** Instead of running: put this text in the input and keep the palette open. */
  fill?: string
  /** Runs without closing (the permission prompt). */
  stay?: () => void
  /** Counted in the recents list used for ranking. */
  remember?: boolean
}
