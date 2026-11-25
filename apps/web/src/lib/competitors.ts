/**
 * How Stilltab compares with the best-known new tab extensions. Based on each product's public store listing and
 * website as read in November 2026. Products change: re-check before every launch and keep the date below current.
 * Wording is deliberately cautious ("Paid", "Partly") where a feature depends on the plan.
 */
export const COMPARED_ON = 'November 2026'

export type Mark = 'yes' | 'no' | 'partly' | 'paid'
export type Competitor = {
  id: string
  name: string
  summary: string
  price: string
  /** Where they are strong: said plainly, so the comparison is fair. */
  strengths: string[]
  rows: Record<RowId, Mark>
}

export const ROWS = [
  { id: 'free', label: 'Useful without paying' },
  { id: 'noAccount', label: 'Works without an account' },
  { id: 'local', label: 'Your data stays on your device by default' },
  { id: 'layout', label: 'Place widgets anywhere on the page' },
  { id: 'tools', label: 'Tasks, notes, focus timer and breathing built in' },
  { id: 'screens', label: 'Several screens of widgets' },
  { id: 'websites', label: 'Websites as widgets' },
  { id: 'games', label: 'Daily puzzles and games' },
  { id: 'calendar', label: 'Calendar on the page' },
  { id: 'backups', label: 'Backups and export' },
] as const
export type RowId = (typeof ROWS)[number]['id']

export const STILLTAB: Record<RowId, Mark> = {
  free: 'yes',
  noAccount: 'yes',
  local: 'yes',
  layout: 'yes',
  tools: 'yes',
  screens: 'yes',
  websites: 'yes',
  games: 'yes',
  calendar: 'yes',
  backups: 'yes',
}

export const COMPETITORS: Competitor[] = [
  {
    id: 'momentum',
    name: 'Momentum',
    summary: 'The best-known inspirational new tab: a daily photo, a focus question and a to-do list, with more behind its Plus plan.',
    price: 'Free; Plus is a paid subscription',
    strengths: ['A huge, polished photo library', 'Many integrations on Plus (task and calendar apps)', 'Apps for several browsers'],
    rows: {
      free: 'yes',
      noAccount: 'partly',
      local: 'partly',
      layout: 'no',
      tools: 'partly',
      screens: 'no',
      websites: 'no',
      games: 'no',
      calendar: 'paid',
      backups: 'partly',
    },
  },
  {
    id: 'dashy',
    name: 'Dashy',
    summary: 'A dashboard-style new tab with many widgets, including websites shown inside the page, and a paid Pro plan.',
    price: 'Free; Pro is a paid subscription',
    strengths: ['A large widget catalogue', 'Embeds many websites directly', 'Strong dashboard feel for power users'],
    rows: {
      free: 'yes',
      noAccount: 'partly',
      local: 'partly',
      layout: 'yes',
      tools: 'partly',
      screens: 'paid',
      websites: 'yes',
      games: 'no',
      calendar: 'partly',
      backups: 'partly',
    },
  },
  {
    id: 'bonjourr',
    name: 'Bonjourr',
    summary: 'A minimalist, open-source new tab inspired by iOS: clock, photo, quotes and quick links. Free, funded by donations.',
    price: 'Free (donations)',
    strengths: ['Open source', 'Very light and private', 'Lovely typography options'],
    rows: {
      free: 'yes',
      noAccount: 'yes',
      local: 'yes',
      layout: 'no',
      tools: 'partly',
      screens: 'no',
      websites: 'no',
      games: 'no',
      calendar: 'no',
      backups: 'yes',
    },
  },
  {
    id: 'tabliss',
    name: 'Tabliss',
    summary: 'A free, open-source new tab with backgrounds and a set of small widgets. Simple and configurable.',
    price: 'Free',
    strengths: ['Open source', 'Many background sources', 'Simple settings'],
    rows: {
      free: 'yes',
      noAccount: 'yes',
      local: 'yes',
      layout: 'no',
      tools: 'partly',
      screens: 'no',
      websites: 'no',
      games: 'no',
      calendar: 'no',
      backups: 'partly',
    },
  },
]
