import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr'
import { AddToChrome } from '@/components/AddToChrome'
import { FeatureCard } from '@/components/blog/FeatureCard'
import { JsonLd } from '@/components/blog/JsonLd'
import { ZoomImage } from '@/components/ZoomImage'
import { ALTERNATIVES, alternativeBySlug } from '@/content/alternatives'
import { featureBySlug, shotSize, shotSrc } from '@/content'
import { site } from '@/lib/site'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => ALTERNATIVES.map((a) => ({ slug: a.slug }))

const SHOT = 'home'
const POSTED = '2026-12-13'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = alternativeBySlug((await params).slug)
  if (!a) return {}
  const { width, height } = shotSize(SHOT)
  return {
    title: a.title,
    description: a.description,
    alternates: { canonical: `/alternatives/${a.slug}` },
    openGraph: {
      type: 'article',
      title: a.title,
      description: a.description,
      url: `/alternatives/${a.slug}`,
      images: [{ url: shotSrc(SHOT), width, height }],
    },
    twitter: { card: 'summary_large_image', title: a.title, description: a.description, images: [shotSrc(SHOT)] },
  }
}

export default async function Alternative({ params }: Props) {
  const a = alternativeBySlug((await params).slug)
  if (!a) notFound()
  const { width, height } = shotSize(SHOT)
  const url = `${site.url}/alternatives/${a.slug}`
  const guides = a.guides.map((s) => featureBySlug(s)).filter((f) => !!f)

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: a.h1,
            description: a.description,
            image: `${site.url}${shotSrc(SHOT)}`,
            datePublished: POSTED,
            dateModified: POSTED,
            mainEntityOfPage: url,
            author: { '@type': 'Organization', name: site.name, url: site.url },
            publisher: { '@type': 'Organization', name: site.name, url: site.url },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: a.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Compare', item: `${site.url}/compare` },
              { '@type': 'ListItem', position: 2, name: a.title, item: url },
            ],
          },
        ]}
      />

      <nav aria-label="Breadcrumb" className="mb-8 text-sm text-fg-muted">
        <Link href="/compare" className="inline-flex items-center gap-1.5 hover:text-fg">
          <ArrowLeft size={14} aria-hidden /> Compare
        </Link>
      </nav>

      <header className="grid gap-6">
        <h1 className="font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.06] tracking-tight text-balance">{a.h1}</h1>
        <div className="grid gap-4 text-xl leading-relaxed text-fg">
          {a.intro.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </header>

      <figure className="my-10 overflow-hidden rounded-[22px] bg-surface shadow-soft ring-1 ring-line">
        <ZoomImage
          shot={{ src: shotSrc(SHOT), alt: 'The Stilltab new tab with a calm photo, the time and a quiet dock', width, height }}
          priority
          sizes="(min-width: 768px) 768px, 100vw"
        />
      </figure>

      <div className="grid gap-12">
        <section className="grid gap-6">
          <h2 className="font-display text-3xl tracking-tight">Why people choose Stilltab</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {a.reasons.map((r) => (
              <li
                key={r.heading}
                className="grid content-start gap-2 rounded-2xl bg-surface p-5 ring-1 ring-line sm:[&:last-child:nth-child(odd)]:col-span-2"
              >
                <h3 className="font-display text-xl tracking-tight">{r.heading}</h3>
                <p className="leading-relaxed text-fg-muted">{r.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-5">
          <h2 className="font-display text-3xl tracking-tight">Stilltab is for you if</h2>
          <ul className="grid list-disc gap-3 pl-6 text-lg leading-relaxed text-fg-muted marker:text-accent">
            {a.fit.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="text-fg-subtle">{a.limits}</p>
        </section>

        <section className="grid gap-5">
          <h2 className="font-display text-3xl tracking-tight">Try it before you install it</h2>
          <p className="text-lg leading-[1.75] text-fg-muted">{a.trying}</p>
          <a href="/try" className="w-fit font-medium underline decoration-accent decoration-2 underline-offset-4 hover:text-fg">
            Open the live demo
          </a>
        </section>

        <section aria-labelledby="faq" className="grid gap-5">
          <h2 id="faq" className="font-display text-3xl tracking-tight">
            Common questions
          </h2>
          <dl className="grid gap-4">
            {a.faq.map((f) => (
              <div key={f.q} className="grid gap-1.5 rounded-2xl bg-surface p-5 ring-1 ring-line">
                <dt className="font-medium">{f.q}</dt>
                <dd className="leading-relaxed text-fg-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <div className="mt-14 flex flex-wrap items-center gap-4 rounded-[28px] bg-fg p-8 text-bg">
        <p className="mr-auto max-w-[24ch] text-2xl font-semibold tracking-[-0.03em]">Free, private and ready in one click.</p>
        <AddToChrome onPhoto />
      </div>

      <section aria-labelledby="next" className="mt-16 grid gap-6">
        <h2 id="next" className="font-display text-3xl tracking-tight">
          Guides worth reading next
        </h2>
        <ul className="grid gap-5 sm:grid-cols-2">
          {guides.map((g) => (
            <li key={g.slug}>
              <FeatureCard feature={g} />
            </li>
          ))}
        </ul>
        <Link href="/compare" className="w-fit font-medium underline decoration-accent decoration-2 underline-offset-4">
          See the full comparison
        </Link>
      </section>
    </article>
  )
}
