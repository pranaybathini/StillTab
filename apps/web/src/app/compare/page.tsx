import type { Metadata } from 'next'
import Link from 'next/link'
import { AddToChrome } from '@/components/AddToChrome'
import { Reveal } from '@/components/Reveal'
import { ZoomImage } from '@/components/ZoomImage'
import { featureBySlug, shotSize, shotSrc } from '@/content'
import { ADVANTAGES } from '@/lib/advantages'

export const metadata: Metadata = {
  title: 'Why Stilltab',
  description:
    'What Stilltab gives you that most new tab extensions do not: privacy, free layout, screens, built-in tools and daily puzzles.',
}

/** One claim per group, each pictured with the real thing and linked to its guide. */
const STORY = [
  { group: 'Privacy', claim: 'Nothing to sign up for. Nobody watching.', slug: 'privacy' },
  { group: 'Your page', claim: 'A page that arranges itself around you.', slug: 'layout-and-dock' },
  { group: 'Built-in tools', claim: 'The small tools you reach for are already here.', slug: 'focus-timer' },
  { group: 'Play', claim: 'A real break, not another feed.', slug: 'game-room' },
  { group: 'Your data', claim: 'Take it with you, or roll it back.', slug: 'backup-and-export' },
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
