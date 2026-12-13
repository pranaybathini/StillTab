import type { Metadata } from 'next'
import Link from 'next/link'
import { AddToChrome } from '@/components/AddToChrome'
import { Reveal } from '@/components/Reveal'
import { ZoomImage } from '@/components/ZoomImage'
import { featureBySlug, shotSize, shotSrc } from '@/content'
import { ALTERNATIVES } from '@/content/alternatives'
import { ADVANTAGES } from '@/lib/advantages'

export const metadata: Metadata = {
  title: 'Stilltab compared with Momentum, Bonjourr and TablissNG',
  description:
    'A plain comparison of Stilltab with Momentum, Bonjourr, TablissNG and Chrome’s default new tab, covering accounts, what costs money, browsers and open source.',
}

/** One claim per group, each pictured with the real thing and linked to its guide. */
const STORY = [
  { group: 'Privacy', claim: 'Nothing to sign up for. Nobody watching.', slug: 'privacy' },
  { group: 'Your page', claim: 'A page that arranges itself around you.', slug: 'layout-and-dock' },
  { group: 'Built-in tools', claim: 'The small tools you reach for are already here.', slug: 'focus-timer' },
  { group: 'Play', claim: 'A real break, not another feed.', slug: 'game-room' },
  { group: 'Your data', claim: 'Take it with you, or roll it back.', slug: 'backup-and-export' },
] as const

/**
 * Public facts only, from each product's own page and 2026 roundups. Review before each release:
 * plans, prices and licences change. Unknown is left out rather than guessed.
 */
type Product = {
  name: string
  account: string
  price: string
  paywall: string
  browsers: string
  source: string
  builtIn: string
  us?: true
}
const PRODUCTS: Product[] = [
  {
    name: 'Stilltab',
    us: true,
    account: 'None',
    price: 'Free',
    paywall: 'Nothing',
    browsers: 'Chrome',
    source: 'Open source (GPL-3.0)',
    builtIn: 'Tasks, notes, calendar, focus timer, countdowns, world clocks, tab stash and games',
  },
  {
    name: 'Momentum',
    account: 'Optional on the free plan',
    price: 'Free, or Plus at $39.95 a year',
    paywall: 'Unlimited Focus Mode, countdowns, world clocks, custom task lists and your own photos',
    browsers: 'Chrome, Firefox, Edge, Safari and iOS',
    source: 'Closed source',
    builtIn: 'To-do list, links, search, calendar and a Pomodoro timer',
  },
  {
    name: 'Bonjourr',
    account: 'None',
    price: 'Free',
    paywall: 'Nothing',
    browsers: 'Chrome, Firefox, Edge and the web',
    source: 'Open source (GPL-3.0)',
    builtIn: 'Clock, weather, quick links and a Pomodoro timer',
  },
  {
    name: 'TablissNG',
    account: 'None',
    price: 'Free',
    paywall: 'Nothing',
    browsers: 'Chrome, Firefox, Edge and the web',
    source: 'Open source (GPL-3.0), a maintained fork of Tabliss',
    builtIn: 'Clock, weather, notes, to-dos, bookmarks and more',
  },
  {
    name: 'Chrome’s default',
    account: 'None',
    price: 'Free',
    paywall: 'Nothing',
    browsers: 'Chrome',
    source: 'Closed source',
    builtIn: 'A search box and shortcuts',
  },
]
const FIELDS = [
  ['Account', 'account'],
  ['Price', 'price'],
  ['Behind a paywall', 'paywall'],
  ['Browsers', 'browsers'],
  ['Source', 'source'],
  ['Built in', 'builtIn'],
] as const

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-28 pb-24 sm:px-6">
      <header className="mb-20 grid gap-5">
        <h1 className="max-w-[16ch] font-display text-[clamp(2.8rem,7vw,5.5rem)] leading-[0.98] tracking-[-0.03em] text-balance">
          What you get here that most new tabs don’t.
        </h1>
        <p className="max-w-[48ch] text-lg text-fg-muted">Everything below is in Stilltab today, and all of it is free.</p>
      </header>

      <section aria-labelledby="compare-h" className="mb-24 grid gap-6 lg:mb-32">
        <div className="grid gap-3">
          <h2
            id="compare-h"
            className="max-w-[24ch] font-display text-[clamp(2rem,4vw,3.2rem)] leading-[1.04] tracking-[-0.02em] text-balance"
          >
            Stilltab next to Momentum, Bonjourr and TablissNG.
          </h2>
          <p className="max-w-[56ch] text-fg-muted">
            Each of these is a good new tab for someone. This table sticks to what is different between them, so you can see which one fits
            you. Stilltab is Chrome only for now and Momentum covers more browsers.
          </p>
        </div>

        {/* Phones: one card per product, Stilltab first. */}
        <ul className="grid gap-3 md:hidden">
          {PRODUCTS.map((p) => (
            <li
              key={p.name}
              className={`grid gap-3 rounded-[18px] p-5 ring-1 ${p.us ? 'bg-accent/10 ring-accent/40' : 'bg-surface ring-line'}`}
            >
              <h3 className="font-display text-xl">{p.name}</h3>
              <dl className="grid gap-2 text-sm">
                {FIELDS.map(([label, key]) => (
                  <div key={key} className="grid grid-cols-[7rem_1fr] gap-3">
                    <dt className="text-fg-subtle">{label}</dt>
                    <dd className={p.us ? 'font-medium text-fg' : 'text-fg-muted'}>{p[key]}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>

        {/* Wider screens: one table, Stilltab's column lifted. */}
        <div className="hidden overflow-hidden rounded-[22px] bg-surface shadow-soft ring-1 ring-line md:block">
          <table className="w-full table-fixed border-collapse text-left text-sm lg:text-base">
            <caption className="sr-only">Stilltab compared with Momentum, Bonjourr, TablissNG and Chrome’s default new tab</caption>
            <colgroup>
              <col className="w-[12%]" />
              {PRODUCTS.map((p) => (
                <col key={p.name} />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b border-line">
                <td className="p-4" />
                {PRODUCTS.map((p) => (
                  <th
                    key={p.name}
                    scope="col"
                    className={`p-4 align-bottom font-semibold ${p.us ? 'bg-accent/10 text-fg' : 'text-fg-muted'}`}
                  >
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FIELDS.map(([label, key]) => (
                <tr key={key} className="border-b border-line last:border-0">
                  <th scope="row" className="p-4 align-top font-medium text-fg-subtle">
                    {label}
                  </th>
                  {PRODUCTS.map((p) => (
                    <td key={p.name} className={`p-4 align-top ${p.us ? 'bg-accent/10 font-medium text-fg' : 'text-fg-muted'}`}>
                      {p[key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-fg-subtle">
          From each product’s own site and repository, checked in December 2026. Plans and prices change, so check theirs too.
        </p>
        <nav aria-label="Coming from another new tab" className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2">
          <span className="text-fg-muted">Coming from another new tab?</span>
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
      </div>
    </div>
  )
}
