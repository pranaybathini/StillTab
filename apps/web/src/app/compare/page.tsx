import type { Metadata } from 'next'
import Link from 'next/link'
import { Check, Minus } from '@phosphor-icons/react/dist/ssr'
import { AddToChrome } from '@/components/AddToChrome'
import { Reveal } from '@/components/Reveal'
import { ZoomImage } from '@/components/ZoomImage'
import { featureBySlug, shotSize, shotSrc } from '@/content'
import { ALTERNATIVES } from '@/content/alternatives'
import { ADVANTAGES } from '@/lib/advantages'

export const metadata: Metadata = {
  title: 'Why Stilltab: a free new tab with tasks, notes and no account',
  description:
    'Stilltab turns your Chrome new tab into a calm daily workspace. Tasks, notes, a calendar, a focus timer and daily puzzles, all free, with no account.',
}

/** One claim per group, each pictured with the real thing and linked to its guide. */
const STORY = [
  { group: 'Privacy', claim: 'Nothing to sign up for. Nobody watching.', slug: 'privacy' },
  { group: 'Your page', claim: 'A page that arranges itself around you.', slug: 'layout-and-dock' },
  { group: 'Built-in tools', claim: 'The small tools you reach for are already here.', slug: 'focus-timer' },
  { group: 'Play', claim: 'A real break, not another feed.', slug: 'game-room' },
  { group: 'Your data', claim: 'Take it with you, or roll it back.', slug: 'backup-and-export' },
] as const

/** Four reasons, each short enough to read at a glance. Every one is true of the extension today. */
const PROOF = [
  { big: 'No account', small: 'Install it and go. Nothing to sign up for.' },
  { big: 'Nothing locked', small: 'Countdowns, world clocks and your own photos are free.' },
  { big: 'On your device', small: 'Tasks and notes never leave your browser.' },
  { big: 'Open source', small: 'GPL-3.0, so anyone can read what it does.' },
] as const

/**
 * What each product lists on its own site or repository, checked December 2026. "yes" is included free, "plus" is
 * behind a paid plan, "part" is a smaller version of the feature, "unlisted" means we could not find it listed. Review
 * before each release, because products add features and change plans.
 */
type Cell = 'yes' | 'plus' | 'part' | 'unlisted' | 'no'
const COLUMNS = ['Stilltab', 'Momentum', 'Bonjourr', 'TablissNG', 'Chrome’s default'] as const
const ROWS: { label: string; cells: [Cell, Cell, Cell, Cell, Cell]; notes?: Partial<Record<number, string>> }[] = [
  { label: 'No account needed', cells: ['yes', 'part', 'yes', 'yes', 'yes'], notes: { 1: 'Plus needs one' } },
  { label: 'Nothing behind a paywall', cells: ['yes', 'no', 'yes', 'yes', 'yes'], notes: { 1: 'Plus is $39.95 a year' } },
  { label: 'Open source', cells: ['yes', 'no', 'yes', 'yes', 'no'] },
  { label: 'Tasks', cells: ['yes', 'yes', 'part', 'yes', 'no'], notes: { 2: 'In notes' } },
  { label: 'Notes', cells: ['yes', 'plus', 'yes', 'yes', 'no'] },
  { label: 'Countdowns', cells: ['yes', 'plus', 'unlisted', 'unlisted', 'no'] },
  { label: 'World clocks', cells: ['yes', 'plus', 'unlisted', 'unlisted', 'no'] },
  { label: 'Your own photo as the background', cells: ['yes', 'plus', 'yes', 'yes', 'yes'] },
  { label: 'Focus timer with ambient sound', cells: ['yes', 'plus', 'part', 'unlisted', 'no'], notes: { 2: 'Timer only' } },
  { label: 'Widgets you place anywhere', cells: ['yes', 'unlisted', 'unlisted', 'yes', 'no'] },
  { label: 'Work and home profiles', cells: ['yes', 'unlisted', 'unlisted', 'unlisted', 'no'] },
  { label: 'Several screens of widgets', cells: ['yes', 'unlisted', 'unlisted', 'unlisted', 'no'] },
  { label: 'Command palette', cells: ['yes', 'unlisted', 'unlisted', 'unlisted', 'no'] },
  { label: 'Daily puzzles and a game room', cells: ['yes', 'unlisted', 'unlisted', 'unlisted', 'no'] },
  { label: 'Backups and earlier versions', cells: ['yes', 'unlisted', 'unlisted', 'unlisted', 'no'] },
]

function Mark({ cell, note }: { cell: Cell; note?: string }) {
  if (cell === 'yes')
    return (
      <span className="inline-flex items-center gap-2">
        <span className="grid size-5 place-items-center rounded-full bg-accent/20 text-fg">
          <Check size={12} weight="bold" aria-hidden />
        </span>
        <span className="sr-only">Included</span>
      </span>
    )
  const text = cell === 'plus' ? 'Plus' : cell === 'part' ? (note ?? 'Partly') : cell === 'unlisted' ? 'Not listed' : (note ?? 'No')
  return (
    <span className="inline-flex items-center gap-1.5 text-fg-subtle">
      {cell === 'no' || cell === 'unlisted' ? <Minus size={12} aria-hidden /> : null}
      <span className={cell === 'plus' ? 'rounded-full bg-surface-sunken px-2 py-0.5 text-xs font-medium text-fg-muted' : 'text-sm'}>
        {text}
      </span>
    </span>
  )
}

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-28 pb-24 sm:px-6">
      <header className="mb-16 grid gap-6">
        <h1 className="max-w-[16ch] font-display text-[clamp(2.8rem,7vw,5.5rem)] leading-[0.98] tracking-[-0.03em] text-balance">
          Your new tab, working as hard as you do.
        </h1>
        <p className="max-w-[52ch] text-lg text-fg-muted">
          Tasks, notes, a calendar and a focus timer on one calm page, with a photo you love behind them. Free, with no account.
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <AddToChrome />
          <a href="/try" className="font-medium underline decoration-accent decoration-2 underline-offset-4 hover:text-fg">
            Try it in your browser first
          </a>
        </div>
      </header>

      <ul className="mb-24 grid gap-px overflow-hidden rounded-[22px] bg-line ring-1 ring-line sm:grid-cols-2 lg:mb-32 lg:grid-cols-4">
        {PROOF.map((p) => (
          <li key={p.big} className="grid content-start gap-1.5 bg-surface p-6">
            <span className="font-display text-2xl tracking-tight text-fg">{p.big}</span>
            <span className="text-fg-muted">{p.small}</span>
          </li>
        ))}
      </ul>

      <section aria-labelledby="compare-h" className="mb-24 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 lg:mb-32">
        <div className="grid gap-3">
          <h2
            id="compare-h"
            className="max-w-[22ch] font-display text-[clamp(2rem,4vw,3.2rem)] leading-[1.04] tracking-[-0.02em] text-balance"
          >
            More built in. Nothing to pay for.
          </h2>
          <p className="max-w-[56ch] text-fg-muted">
            Every row below is free in Stilltab. Where another new tab asks for a paid plan, the table says so.
          </p>
        </div>
        <div className="relative overflow-x-auto rounded-[22px] bg-surface shadow-soft ring-1 ring-line">
          <table className="w-full min-w-[46rem] border-collapse text-left text-sm lg:text-base">
            <caption className="sr-only">
              Stilltab compared with Momentum, Bonjourr, TablissNG and Chrome’s default new tab, feature by feature
            </caption>
            <thead>
              <tr className="border-b border-line">
                <td className="sticky left-0 z-10 bg-surface p-4" />
                {COLUMNS.map((c, i) => (
                  <th key={c} scope="col" className={`p-4 font-semibold ${i === 0 ? 'bg-accent/10 text-fg' : 'text-fg-muted'}`}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.label} className="border-b border-line">
                  <th scope="row" className="sticky left-0 z-10 bg-surface p-4 font-medium text-fg">
                    {r.label}
                  </th>
                  {r.cells.map((c, i) => (
                    <td key={COLUMNS[i]} className={`p-4 ${i === 0 ? 'bg-accent/10' : ''}`}>
                      <Mark cell={c} note={r.notes?.[i]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="max-w-[72ch] text-sm text-fg-subtle">
          A tick means the product lists it on its own site or repository. “Not listed” means we could not find it there in December 2026.
          Products add features and change plans, so check theirs too. Stilltab is Chrome only for now.
        </p>
      </section>

      <div className="grid gap-24 lg:gap-32">
        {STORY.map((s, i) => {
          const f = featureBySlug(s.slug)!
          const items = ADVANTAGES.find((g) => g.group === s.group)!.items
          const flip = i % 2 === 1
          return (
            <Reveal key={s.group} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
              <div className={`grid gap-6 ${flip ? 'lg:order-2' : ''}`}>
                <h2 className="max-w-[18ch] font-display text-[clamp(2rem,4vw,3.2rem)] leading-[1.04] tracking-[-0.02em] text-balance">
                  {s.claim}
                </h2>
                <ul className="grid gap-4">
                  {items.map((a) => (
                    <li key={a.title} className="grid gap-0.5">
                      <span className="font-medium text-fg">{a.title}</span>
                      <span className="text-fg-muted">{a.detail}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/blog/${s.slug}`}
                  className="w-fit font-medium underline decoration-accent decoration-2 underline-offset-4 hover:text-fg"
                >
                  Read how {f.name.toLowerCase()} works
                </Link>
              </div>
              <div
                className={`max-h-[520px] overflow-hidden rounded-[22px] bg-surface shadow-soft ring-1 ring-line ${flip ? 'lg:order-1' : ''}`}
              >
                <ZoomImage shot={{ src: shotSrc(s.slug), alt: f.alt, ...shotSize(s.slug) }} sizes="(min-width: 1024px) 560px, 100vw" />
              </div>
            </Reveal>
          )
        })}
      </div>

      <div className="mt-28 grid justify-items-start gap-5 border-t border-line pt-12">
        <p className="max-w-[28ch] font-display text-3xl leading-tight text-balance">See it for yourself. It takes ten seconds.</p>
        <AddToChrome />
        <nav aria-label="Coming from another new tab" className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-4 text-sm">
          <span className="text-fg-subtle">Coming from another new tab?</span>
          {ALTERNATIVES.map((a) => (
            <Link
              key={a.slug}
              href={`/alternatives/${a.slug}`}
              className="font-medium underline decoration-accent decoration-2 underline-offset-4 hover:text-fg"
            >
              Switching from {a.name}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  )
}
