import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Check, CloudSlash, LockSimple } from '@phosphor-icons/react/dist/ssr'
import { games, PAID_PLANS, PRICES } from '@stilltab/core'
import { AddToChrome } from '@/components/AddToChrome'
import { TryOnline } from '@/components/TryOnline'
import { LiveHero } from '@/components/home/LiveHero'
import { Customisations } from '@/components/home/Customisations'
import { FeatureIndex } from '@/components/home/FeatureIndex'
import { ProfilesScreens } from '@/components/home/ProfilesScreens'
import { SyncSection } from '@/components/home/SyncSection'
import { Showcase } from '@/components/home/Showcase'
import { StyleDemo } from '@/components/home/StyleDemo'
import { Reveal } from '@/components/Reveal'
import { JsonLd } from '@/components/blog/JsonLd'
import { formatPrice, mailTo, site } from '@/lib/site'

const MARQUEE = [
  'lake-dusk',
  'dolomites',
  'misty-hills',
  'pine-sunset',
  'milky-arch',
  'forest-light',
  'still-lake',
  'above-clouds',
  'snow-peaks',
]

// A fixed puzzle for the illustration (the real one changes daily inside the extension).
const SUDOKU = games.sudoku.generate(games.mulberry32(20261125), 'easy').puzzle

export default function Home() {
  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: site.name,
            url: site.url,
            description: site.description,
          },
          {
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: site.name,
            url: site.url,
            description: site.description,
            applicationCategory: 'ProductivityApplication',
            operatingSystem: 'Chrome',
            image: `${site.url}/shots/hero.jpg`,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            author: { '@type': 'Person', name: site.publisher, url: site.homeUrl },
          },
        ]}
      />
      <LiveHero />

      {/* Photo library, drifting by. */}
      <section aria-label="Photo library" className="overflow-hidden py-16">
        <p className="mx-auto mb-8 max-w-7xl px-4 text-center text-fg-muted sm:px-6">
          Calm photos, live scenes, a new photo every day, or your own.
        </p>
        <div className="flex w-max gap-4 st-marquee">
          {[...MARQUEE, ...MARQUEE].map((p, i) => (
            <div key={`${p}-${i}`} className="relative h-36 w-56 shrink-0 overflow-hidden rounded-2xl sm:h-44 sm:w-72">
              <Image src={`/photos/${p}.jpg`} alt="" fill sizes="288px" className="object-cover" />
            </div>
          ))}
        </div>
      </section>

      {/* Product tour. */}
      <section id="features" className="mx-auto max-w-7xl scroll-mt-16 px-4 py-12 sm:px-6">
        <Reveal className="mb-4 max-w-3xl lg:mb-0">
          <h2 className="font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-[1.02]">Everything you reach for. Nothing you don’t.</h2>
        </Reveal>
        <Showcase />
      </section>

      <ProfilesScreens />
      <Customisations />
      <SyncSection />

      {/* Bento of live details. */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-6">
          <Reveal className="lg:col-span-4">
            <StyleDemo />
          </Reveal>
          <Reveal delay={0.06} className="lg:col-span-2">
            <div className="grid h-full min-h-[380px] content-between justify-items-center gap-6 rounded-[28px] bg-surface p-8 text-center ring-1 ring-line">
              <div className="grid gap-2">
                <h3 className="text-2xl font-semibold tracking-[-0.03em]">Breathe</h3>
                <p className="text-fg-muted">One minute, guided. Follow the circle.</p>
              </div>
              <div className="relative grid size-44 place-items-center">
                <span className="absolute inset-0 rounded-full bg-accent/15 st-breathe" />
                <span className="absolute inset-6 rounded-full bg-accent/25 st-breathe [animation-delay:150ms]" />
                <span className="relative text-sm font-medium text-accent">in · hold · out</span>
              </div>
              <span />
            </div>
          </Reveal>
          <Reveal className="lg:col-span-2">
            <div className="grid h-full content-between gap-8 rounded-[28px] bg-fg p-8 text-bg">
              <LockSimple size={32} weight="duotone" aria-hidden />
              <div className="grid gap-3">
                <h3 className="text-2xl font-semibold tracking-[-0.03em]">Your data stays in your browser.</h3>
                <ul className="grid gap-2 text-bg/75">
                  {['No account to make', 'No analytics or tracking', 'Never reads the sites you visit'].map((t) => (
                    <li key={t} className="flex items-center gap-2">
                      <Check size={16} weight="bold" aria-hidden /> {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.06} className="lg:col-span-2">
            <div className="grid h-full content-between gap-6 rounded-[28px] bg-surface p-8 ring-1 ring-line">
              <div className="grid gap-2">
                <h3 className="text-2xl font-semibold tracking-[-0.03em]">Daily Sudoku</h3>
                <p className="text-fg-muted">The same puzzle for everyone today.</p>
              </div>
              <div
                className="grid aspect-square w-full max-w-[240px] grid-cols-9 overflow-hidden rounded-xl bg-surface-2 ring-1 ring-line"
                aria-hidden
              >
                {SUDOKU.map((v, i) => (
                  <span
                    key={i}
                    className={`grid place-items-center text-[11px] font-medium tabular-nums ${i % 3 === 2 && i % 9 !== 8 ? 'border-r border-fg/20' : ''} ${Math.floor(i / 9) % 3 === 2 && i < 72 ? 'border-b border-fg/20' : ''}`}
                  >
                    {v || ''}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.12} className="lg:col-span-2">
            <div className="grid h-full content-between gap-6 overflow-hidden rounded-[28px] bg-surface p-8 ring-1 ring-line">
              <div className="grid gap-2">
                <h3 className="text-2xl font-semibold tracking-[-0.03em]">Screens</h3>
                <p className="text-fg-muted">One for work, one for home. Swipe between them, drag widgets across.</p>
              </div>
              <div className="relative h-40" aria-hidden>
                {['pine-sunset', 'still-lake', 'lake-dusk'].map((p, i) => (
                  <div
                    key={p}
                    className="absolute top-0 h-32 w-[78%] overflow-hidden rounded-2xl shadow-soft ring-1 ring-line"
                    style={{ left: `${i * 11}%`, top: `${i * 12}px`, zIndex: i }}
                  >
                    <Image src={`/photos/${p}.jpg`} alt="" fill sizes="300px" className="object-cover" />
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <FeatureIndex />

      {/* Pricing, short. */}
      {PAID_PLANS && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
            <Reveal className="grid gap-5">
              <h2 className="font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-[1.02]">Free for good. Pro if you want more.</h2>
              <p className="max-w-[46ch] text-lg text-fg-muted">
                The essentials never cost anything and never move behind a paywall. Pro adds the full library, every theme and game, and
                more screens.
              </p>
              <Link
                href="/pricing"
                className="inline-flex w-fit items-center gap-2 font-medium underline decoration-accent decoration-2 underline-offset-4"
              >
                Compare plans <ArrowRight size={16} aria-hidden />
              </Link>
            </Reveal>
            <Reveal delay={0.08} className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2 rounded-[28px] bg-surface p-8 ring-1 ring-line">
                <p className="font-medium">Free</p>
                <p className="text-5xl font-semibold tracking-[-0.04em]">$0</p>
                <p className="text-sm text-fg-subtle">No account needed</p>
              </div>
              <div className="grid gap-2 rounded-[28px] bg-accent p-8 text-accent-fg">
                <p className="font-medium">Pro</p>
                <p className="text-5xl font-semibold tracking-[-0.04em]">{formatPrice(PRICES.yearly)}</p>
                <p className="text-sm opacity-80">a year, or {formatPrice(PRICES.monthly)} a month. Free during early access.</p>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* Support, in place of pricing while everything is free. */}
      {!PAID_PLANS && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <Reveal className="grid justify-items-start gap-5">
            <h2 className="font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-[1.02]">Completely free. Built by one person.</h2>
            <p className="max-w-[56ch] text-lg text-fg-muted">
              Stilltab is a personal project by{' '}
              <a href={site.homeUrl} className="text-fg underline decoration-accent decoration-2 underline-offset-4">
                {site.homeHost}
              </a>
              . Nothing is locked and there are no ads. If it makes your day a little calmer, you can help keep it going. Missing something?
              Tell me and it may be next.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/support"
                className="inline-flex h-12 items-center rounded-full bg-accent px-6 font-medium text-accent-fg transition-transform duration-200 ease-calm hover:-translate-y-px active:translate-y-px"
              >
                Support Stilltab
              </Link>
              <a
                href={mailTo('Stilltab feature request')}
                className="inline-flex h-12 items-center rounded-full px-6 font-medium ring-1 ring-line transition-[transform,background-color] duration-200 ease-calm hover:-translate-y-px hover:bg-surface active:translate-y-px"
              >
                Request a feature
              </a>
            </div>
          </Reveal>
        </section>
      )}

      {/* Close. */}
      <section className="px-4 pt-10 sm:px-6">
        <div className="relative isolate mx-auto grid min-h-[70vh] max-w-7xl place-items-center overflow-hidden rounded-[36px] px-6 py-24 text-center text-white">
          <Image src="/photos/misty-hills.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover" />
          <div className="absolute inset-0 -z-10 bg-black/35" />
          <div className="grid justify-items-center gap-6">
            <CloudSlash size={28} className="opacity-80" aria-hidden />
            <h2 className="max-w-[16ch] text-[clamp(2.6rem,6vw,5rem)] leading-[1] font-semibold tracking-[-0.04em]">Open a calmer tab.</h2>
            <p className="max-w-[40ch] text-lg text-white/85">Free, private, and ready in one click.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <AddToChrome onPhoto />
              <TryOnline onPhoto />
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
