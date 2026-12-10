import type { Metadata } from 'next'
import { AddToChrome } from '@/components/AddToChrome'
import { FeatureCard } from '@/components/blog/FeatureCard'
import { JsonLd } from '@/components/blog/JsonLd'
import { FEATURES, GROUPS, featuresIn } from '@/content'
import { site } from '@/lib/site'

const title = 'Stilltab guides: every feature, explained'
const description = `${FEATURES.length} short guides to everything in Stilltab: photos, themes, profiles, screens, tasks, focus timer, calendar, games and more. Free and private.`

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/blog' },
  openGraph: { type: 'website', title, description, url: '/blog', images: [{ url: '/blog/home.jpg', width: 1440, height: 900 }] },
}

export default function BlogIndex() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: title,
          description,
          url: `${site.url}/blog`,
          hasPart: FEATURES.map((f) => ({ '@type': 'Article', headline: f.h1, url: `${site.url}/blog/${f.slug}` })),
        }}
      />
      <header className="mb-14 grid max-w-3xl gap-5">
        <p className="text-sm font-medium text-accent">Blog</p>
        <h1 className="font-display text-[clamp(2.4rem,5vw,4rem)] leading-[1.05] tracking-tight">Every Stilltab feature, explained.</h1>
        <p className="max-w-[56ch] text-lg text-fg-muted">
          Short, plain guides with real screenshots. Each one starts with a moment you will know, shows what Stilltab does about it, and
          says what it needs and what it leaves alone.
        </p>
        <nav aria-label="Topics" className="flex flex-wrap gap-2 pt-1">
          {GROUPS.map((g) => (
            <a
              key={g.id}
              href={`#${g.id}`}
              className="rounded-full bg-surface px-4 py-2 text-sm ring-1 ring-line transition-colors hover:bg-surface-2"
            >
              {g.name}
            </a>
          ))}
        </nav>
      </header>

      <div className="grid gap-20">
        {GROUPS.map((g, gi) => (
          <section key={g.id} id={g.id} aria-labelledby={`${g.id}-h`} className="scroll-mt-24">
            <div className="mb-8 grid max-w-2xl gap-2">
              <h2 id={`${g.id}-h`} className="font-display text-3xl tracking-tight md:text-4xl">
                {g.name}
              </h2>
              <p className="text-fg-muted">{g.intro}</p>
            </div>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featuresIn(g.id).map((f, i) => (
                <li key={f.slug}>
                  <FeatureCard feature={f} priority={gi === 0 && i < 3} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="mt-24 flex flex-wrap items-center gap-4 rounded-[28px] bg-surface p-8 ring-1 ring-line">
        <p className="mr-auto max-w-[40ch] text-xl font-semibold tracking-[-0.02em]">Free, private, and ready in one click.</p>
        <AddToChrome />
      </div>
    </div>
  )
}
