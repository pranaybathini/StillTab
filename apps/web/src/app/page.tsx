import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, CloudSlash, DownloadSimple, LockSimple } from '@phosphor-icons/react/dist/ssr'
import { PRICES } from '@stilltab/core'
import { AddToChrome } from '@/components/AddToChrome'
import { MarkCell } from '@/components/MarkCell'
import { Reveal } from '@/components/Reveal'
import { COMPETITORS, ROWS, STILLTAB } from '@/lib/competitors'
import { formatPrice } from '@/lib/site'

const TEASER_ROWS = ROWS.filter((r) => ['noAccount', 'local', 'layout', 'games', 'websites'].includes(r.id))

const WIDGETS = [
  'Tasks',
  'Notes',
  'Focus timer',
  'Breathe',
  'Weather',
  'World clocks',
  'Calendar',
  'Countdown',
  'Websites',
  'Calculator',
  'Converter',
  'Bookmarks',
  'Tab stash',
  'Todoist',
  'Intention',
  'Gratitude',
  'Password',
  'Time tracker',
]

export default function Home() {
  return (
    <>
      {/* Hero: words on the left, the product on the right. Fits one screen on a laptop. */}
      <section className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[0.9fr_1.4fr] lg:gap-14">
        <Reveal className="grid content-center gap-7">
          <h1 className="font-display text-[clamp(2.6rem,5.4vw,4.6rem)] leading-[1.02] tracking-tight text-balance">
            A new tab that lets you <em className="text-accent">breathe.</em>
          </h1>
          <p className="max-w-[46ch] text-lg leading-relaxed text-fg-muted">
            A beautiful photo, the time, and the few things you need today. Place small tools anywhere, hide everything with one setting,
            and keep your data on your own device.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <AddToChrome />
            <Link
              href="/compare"
              className="inline-flex h-12 items-center gap-2 rounded-full px-5 text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
            >
              How it compares <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
          <p className="text-sm text-fg-subtle">Free forever for the essentials. No account, no tracking.</p>
        </Reveal>
        <Reveal delay={0.12} className="relative">
          <div className="overflow-hidden rounded-3xl shadow-soft ring-1 ring-line">
            <Image
              src="/shots/hero.jpg"
              alt="Stilltab on a violet lakeside photo: a large clock, a greeting, search, shortcuts, and Focus, Notes and Tasks widgets."
              width={2880}
              height={1800}
              priority
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="h-auto w-full"
            />
          </div>
          <div className="absolute -bottom-10 -left-6 hidden w-[42%] overflow-hidden rounded-3xl shadow-soft ring-4 ring-bg md:block">
            <Image
              src="/shots/quiet.jpg"
              alt="Quiet layout: only the time over snowy peaks."
              width={2880}
              height={1800}
              sizes="25vw"
              className="h-auto w-full"
            />
          </div>
        </Reveal>
      </section>

      {/* Features: an uneven grid of real screens. */}
      <section id="features" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
        <Reveal className="mb-12 grid gap-4 md:grid-cols-[1fr_1fr] md:items-end">
          <h2 className="font-display text-4xl leading-tight tracking-tight md:text-5xl">Everything you reach for, nothing you don’t.</h2>
          <p className="max-w-[52ch] text-fg-muted md:justify-self-end">
            Turn on the widgets you want, drag them where they feel right, and keep a second screen for work. When you only want the view,
            Quiet shows just the time.
          </p>
        </Reveal>
        <div className="grid gap-5 lg:grid-cols-6">
          <Reveal className="lg:col-span-4">
            <Feature
              img="/shots/paper.jpg"
              alt="Light theme with an editorial clock, solid widgets and a turquoise mountain lake."
              title="Make it yours"
              body="Themes, eight clock faces, four widget styles, your own photo or video, and a new photo every day if you like."
            />
          </Reveal>
          <Reveal delay={0.08} className="lg:col-span-2">
            <div className="grid h-full content-between gap-8 rounded-3xl bg-surface p-7 ring-1 ring-line">
              <div className="grid gap-3">
                <h3 className="font-display text-2xl">Small tools, placed anywhere</h3>
                <p className="text-fg-muted">
                  Widgets keep clear of the clock and of each other, and wait in the dock when the window is small.
                </p>
              </div>
              <ul className="flex flex-wrap gap-2" aria-label="Widgets">
                {WIDGETS.map((w) => (
                  <li key={w} className="rounded-full bg-surface-2 px-3 py-1.5 text-sm text-fg-muted">
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal className="lg:col-span-3">
            <Feature
              img="/shots/games.jpg"
              alt="The game room: daily Sudoku and daily word cards over a galaxy photo, with a grid of games below."
              title="A game room for the in-between"
              body="A daily Sudoku and a daily word, the same for everyone, plus quick classics. Streaks, best scores, no ads."
            />
          </Reveal>
          <Reveal delay={0.08} className="lg:col-span-3">
            <Feature
              img="/shots/hero.jpg"
              alt="Focus timer, Notes and Tasks widgets around the clock."
              title="Focus without another app"
              body="A focus timer with ambient sound, a short breathing exercise, tasks and notes. Notifications only if you ask for them."
            />
          </Reveal>
        </div>
      </section>

      {/* Privacy: said plainly, with what it means in practice. */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-12 rounded-3xl bg-surface-2 p-8 md:p-14 lg:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <h2 className="font-display text-4xl leading-tight tracking-tight md:text-5xl">Your tasks never leave your browser.</h2>
            <p className="mt-5 max-w-[48ch] text-fg-muted">
              Stilltab has no account to make and no analytics. What you write is stored by Chrome on this device. An account exists only if
              you choose Pro, and it holds your plan, never your notes.
            </p>
            <Link href="/privacy" className="mt-6 inline-flex items-center gap-2 text-fg underline decoration-accent underline-offset-4">
              Read the privacy policy <ArrowRight size={15} aria-hidden />
            </Link>
          </Reveal>
          <Reveal delay={0.1}>
            <ul className="divide-y divide-line">
              {[
                { icon: CloudSlash, t: 'No tracking', d: 'No analytics, advertising or crash reporting in the extension.' },
                {
                  icon: LockSimple,
                  t: 'Fewest permissions',
                  d: 'It never asks to read the websites you visit. Extra access is asked for one feature at a time.',
                },
                { icon: DownloadSimple, t: 'Yours to keep', d: 'Snapshots, backups and export are free, always.' },
              ].map(({ icon: Icon, t, d }) => (
                <li key={t} className="grid grid-cols-[auto_1fr] gap-4 py-5 first:pt-0 last:pb-0">
                  <Icon size={22} className="mt-0.5 text-accent" aria-hidden />
                  <div>
                    <p className="font-medium">{t}</p>
                    <p className="text-fg-muted">{d}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Comparison teaser. */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-[18ch] font-display text-4xl leading-tight tracking-tight md:text-5xl">How it sits beside the others</h2>
          <Link
            href="/compare"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-surface-2 px-5 text-sm font-medium hover:bg-surface"
          >
            Full comparison <ArrowRight size={15} aria-hidden />
          </Link>
        </Reveal>
        <Reveal className="overflow-x-auto rounded-3xl ring-1 ring-line">
          <table className="w-full min-w-[720px] text-left">
            <thead className="bg-surface text-sm">
              <tr>
                <th scope="col" className="p-4 font-medium text-fg-muted">
                  Feature
                </th>
                <th scope="col" className="p-4 font-semibold text-accent">
                  Stilltab
                </th>
                {COMPETITORS.map((c) => (
                  <th key={c.id} scope="col" className="p-4 font-medium">
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {TEASER_ROWS.map((r) => (
                <tr key={r.id}>
                  <th scope="row" className="p-4 font-normal text-fg-muted">
                    {r.label}
                  </th>
                  <td className="bg-accent-soft p-4">
                    <MarkCell mark={STILLTAB[r.id]} />
                  </td>
                  {COMPETITORS.map((c) => (
                    <td key={c.id} className="p-4">
                      <MarkCell mark={c.rows[r.id]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal>
      </section>

      {/* Closing call to action over a bundled photo. */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-3xl">
          <Image src="/photos/snow-peaks.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
          <div className="grid max-w-xl gap-6 p-8 text-white md:p-16">
            <h2 className="font-display text-4xl leading-tight tracking-tight md:text-5xl">Start with a calmer tab.</h2>
            <p className="text-white/80">
              The essentials are free for good. Pro adds the full library, every theme and game, and more screens, from{' '}
              {formatPrice(PRICES.yearly)} a year.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <AddToChrome />
              <Link
                href="/pricing"
                className="inline-flex h-12 items-center rounded-full px-5 text-white/90 ring-1 ring-white/40 hover:bg-white/10"
              >
                See pricing
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

function Feature({ img, alt, title, body }: { img: string; alt: string; title: string; body: string }) {
  return (
    <figure className="group grid h-full gap-5 rounded-3xl bg-surface p-3 ring-1 ring-line">
      <div className="overflow-hidden rounded-[18px]">
        <Image
          src={img}
          alt={alt}
          width={2880}
          height={1800}
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="h-auto w-full transition-transform duration-700 ease-calm group-hover:scale-[1.02]"
        />
      </div>
      <figcaption className="grid gap-2 px-4 pb-4">
        <h3 className="font-display text-2xl">{title}</h3>
        <p className="max-w-[56ch] text-fg-muted">{body}</p>
      </figcaption>
    </figure>
  )
}
