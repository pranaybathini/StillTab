import { whatsNew } from './features/whats-new'
import { makeItYours } from './features/make-it-yours'
import { organise } from './features/organise'
import { getThingsDone } from './features/get-things-done'
import { stayFocused } from './features/stay-focused'
import { takeABreak } from './features/take-a-break'
import { yoursAlone } from './features/yours-alone'
import shots from './shots.json'
import type { Feature, Group, GroupId } from './types'

export type { Feature, Group, GroupId }

export const GROUPS: Group[] = [
  {
    id: 'whats-new',
    name: 'What’s new',
    intro: 'What you can make with Stilltab 0.2: a glass look, your own colours, a quiet page for focus and more.',
  },
  {
    id: 'make-it-yours',
    name: 'Make it yours',
    intro: 'Photos, scenes, themes, clocks and layout. Change how your new tab looks until it feels like yours.',
  },
  {
    id: 'organise',
    name: 'Organise',
    intro: 'Profiles, screens, shortcuts, search and the command palette. Keep work, study and home apart.',
  },
  { id: 'get-things-done', name: 'Get things done', intro: 'Tasks, calendar, notes, weather and small tools you reach for every day.' },
  {
    id: 'stay-focused',
    name: 'Stay focused',
    intro: 'A focus timer, guided breathing, a quiet page and hot corners that get out of your way.',
  },
  {
    id: 'take-a-break',
    name: 'Take a break',
    intro: 'A game room for the gaps between things, with a puzzle and a word that change every day.',
  },
  { id: 'yours-alone', name: 'Yours alone', intro: 'Backups, earlier versions and what Stilltab keeps on your device and what it sends.' },
]

export const FEATURES: Feature[] = [
  ...whatsNew,
  ...makeItYours,
  ...organise,
  ...getThingsDone,
  ...stayFocused,
  ...takeABreak,
  ...yoursAlone,
]

export const featureBySlug = (slug: string) => FEATURES.find((f) => f.slug === slug)
export const featuresIn = (group: GroupId) => FEATURES.filter((f) => f.group === group)
export const relatedOf = (f: Feature) => f.related.map((s) => featureBySlug(s)).filter((x): x is Feature => !!x)
export const groupOf = (f: Feature) => GROUPS.find((g) => g.id === f.group)!

/** Width and height of `public/blog/<slug>.jpg`, written by `apps/extension/scripts/capture-site-shots.mjs`. */
export const shotSize = (slug: string): { width: number; height: number } => {
  const [width, height] = (shots as Record<string, number[]>)[slug] ?? [1440, 900]
  return { width: width!, height: height! }
}
export const shotSrc = (slug: string) => `/blog/${slug}.jpg`

export const postWords = (f: Feature) =>
  [...f.moment, ...f.body, f.tip, ...f.steps, ...f.good].join(' ').split(/\s+/).filter(Boolean).length

/** The day the feature guides went live; used in structured data. */
export const PUBLISHED = '2026-12-10'
/** The tip is stored with its lead-in so it reads well as plain data; the page shows it under its own heading. */
export const tipText = (f: Feature) => {
  const t = f.tip.replace(/^A setup that works:\s*/, '')
  return t.charAt(0).toUpperCase() + t.slice(1)
}
