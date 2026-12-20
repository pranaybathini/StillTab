import Link from 'next/link'
import { Reveal } from '@/components/Reveal'
import { CUSTOMISATIONS } from '@/lib/customisations'

const ALSO = [
  ['New in 0.2: bookmarks in groups, clearer glass and website icons', '/blog/whats-new-0-2'],
  ['Glass you can turn off for thin, flat outlines', '/blog/widget-looks'],
  ['A photo library, live scenes, video, a daily photo, or your own', '/blog/photo-library'],
  ['A greeting with your name, and a quote that changes daily or on every tab', '/blog/greeting-and-quote'],
  ['Your own tab title, with an icon or emoji', '/blog/tab-title-and-icon'],
  ['Your own CSS, with safe limits', '/blog/custom-css'],
  ['A dock you can move, hide and rearrange', '/blog/layout-and-dock'],
  ['A quiet page and an idle screensaver', '/blog/quiet-mode'],
] as const

export function Customisations() {
  return (
    <section aria-labelledby="cu-h" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <Reveal className="mb-10 grid max-w-3xl gap-4">
        <h2 id="cu-h" className="font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-[1.02]">
          Change almost everything.
        </h2>
        <p className="text-lg text-fg-muted">The numbers below are what the extension really offers today.</p>
      </Reveal>
      <Reveal>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CUSTOMISATIONS.map((s) => (
            <li key={s.label}>
              <Link
                href={s.href}
                className="grid h-full content-between gap-2 rounded-[22px] bg-surface p-5 ring-1 ring-line transition-[transform,background-color] duration-300 ease-calm hover:-translate-y-0.5 hover:bg-surface-2"
              >
                <span className="text-5xl font-semibold tracking-[-0.04em] tabular-nums">{s.n}</span>
                <span className="text-fg-muted">{s.label}</span>
              </Link>
            </li>
          ))}
        </ul>
        <ul className="mt-8 grid gap-x-10 gap-y-3 text-fg-muted sm:grid-cols-2">
          {ALSO.map(([t, href]) => (
            <li key={t}>
              <Link
                href={href}
                className="underline decoration-line decoration-2 underline-offset-4 transition-colors hover:text-fg hover:decoration-accent"
              >
                {t}
              </Link>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  )
}
