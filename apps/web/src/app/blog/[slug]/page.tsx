import type { Metadata } from 'next'
import Link from 'next/link'
import { ZoomImage } from '@/components/ZoomImage'
import { notFound } from 'next/navigation'
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr'
import { AddToChrome } from '@/components/AddToChrome'
import { FeatureCard } from '@/components/blog/FeatureCard'
import { JsonLd } from '@/components/blog/JsonLd'
import { FEATURES, PUBLISHED, featureBySlug, groupOf, relatedOf, shotSize, shotSrc, tipText } from '@/content'
import { site } from '@/lib/site'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => FEATURES.map((f) => ({ slug: f.slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = featureBySlug((await params).slug)
  if (!f) return {}
  const { width, height } = shotSize(f.slug)
  return {
    title: f.title,
    description: f.description,
    alternates: { canonical: `/blog/${f.slug}` },
    openGraph: {
      type: 'article',
      title: f.title,
      description: f.description,
      url: `/blog/${f.slug}`,
      images: [{ url: shotSrc(f.slug), width, height, alt: f.alt }],
    },
    twitter: { card: 'summary_large_image', title: f.title, description: f.description, images: [shotSrc(f.slug)] },
  }
}

export default async function Post({ params }: Props) {
  const f = featureBySlug((await params).slug)
  if (!f) notFound()
  const group = groupOf(f)
  const { width, height } = shotSize(f.slug)
  const tall = height / width > 0.8
  const narrow = height / width > 1.5
  const url = `${site.url}/blog/${f.slug}`
  const related = relatedOf(f)

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: f.h1,
            description: f.description,
            image: `${site.url}${shotSrc(f.slug)}`,
            datePublished: f.published ?? PUBLISHED,
            dateModified: f.published ?? PUBLISHED,
            mainEntityOfPage: url,
            author: { '@type': 'Organization', name: site.name, url: site.url },
            publisher: { '@type': 'Organization', name: site.name, url: site.url },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'HowTo',
            name: `How to use ${f.name} in Stilltab`,
            step: f.steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text })),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Blog', item: `${site.url}/blog` },
              { '@type': 'ListItem', position: 2, name: group.name, item: `${site.url}/blog#${group.id}` },
              { '@type': 'ListItem', position: 3, name: f.name, item: url },
            ],
          },
        ]}
      />

      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 text-sm text-fg-muted">
          <Link href="/blog" className="inline-flex items-center gap-1.5 hover:text-fg">
            <ArrowLeft size={14} aria-hidden /> Blog
          </Link>
          <span aria-hidden>/</span>
          <Link href={`/blog#${group.id}`} className="hover:text-fg">
            {group.name}
          </Link>
        </nav>
      </div>

      <header className="grid gap-6">
        <h1 className="font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.06] tracking-tight">{f.h1}</h1>
        <div className="grid gap-4 text-xl leading-relaxed text-fg">
          {f.moment.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </header>

      <figure
        className={`my-10 overflow-hidden rounded-[22px] bg-surface shadow-soft ring-1 ring-line ${narrow ? 'mx-auto max-w-[400px]' : tall ? 'mx-auto max-w-[520px]' : ''}`}
      >
        <ZoomImage shot={{ src: shotSrc(f.slug), alt: f.alt, width, height }} priority sizes="(min-width: 768px) 768px, 100vw" />
      </figure>

      <div className="grid gap-5 text-lg leading-[1.75] text-fg-muted">
        {f.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>

      {f.gallery?.map((g) => (
        <figure key={g.shot} className="my-10 grid gap-3">
          <div className="overflow-hidden rounded-[22px] bg-surface shadow-soft ring-1 ring-line">
            <ZoomImage shot={{ src: shotSrc(g.shot), alt: g.alt, ...shotSize(g.shot) }} sizes="(min-width: 768px) 768px, 100vw" />
          </div>
          <figcaption className="text-fg-muted">{g.caption}</figcaption>
        </figure>
      ))}

      <aside className="my-10 grid gap-2 rounded-[22px] bg-surface p-6 ring-1 ring-line sm:p-8">
        <h2 className="text-sm font-medium text-accent">A setup that works</h2>
        <p className="text-lg leading-relaxed">{tipText(f)}</p>
      </aside>

      <section aria-labelledby="try" className="mt-12 grid gap-5">
        <h2 id="try" className="font-display text-3xl tracking-tight">
          How do I try it?
        </h2>
        <ol className="grid gap-3">
          {f.steps.map((s, i) => (
            <li key={s} className="flex gap-4 rounded-2xl bg-surface p-4 ring-1 ring-line sm:p-5">
              <span
                className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-fg"
                aria-hidden
              >
                {i + 1}
              </span>
              <span className="pt-0.5 text-[1.05rem] leading-relaxed">{s}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="know" className="mt-12 grid gap-5">
        <h2 id="know" className="font-display text-3xl tracking-tight">
          What should I know first?
        </h2>
        <ul className="grid list-disc gap-3 pl-6 text-lg leading-relaxed text-fg-muted marker:text-accent">
          {f.good.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
      </section>

      <div className="mt-14 flex flex-wrap items-center gap-4 rounded-[28px] bg-fg p-8 text-bg">
        <p className="mr-auto max-w-[24ch] text-2xl font-semibold tracking-[-0.03em]">Free, private, and ready in one click.</p>
        <AddToChrome onPhoto />
      </div>

      <section aria-labelledby="next" className="mt-16 grid gap-6">
        <h2 id="next" className="font-display text-3xl tracking-tight">
          Keep reading
        </h2>
        <ul className="grid gap-5 sm:grid-cols-2">
          {related.map((r) => (
            <li key={r.slug}>
              <FeatureCard feature={r} />
            </li>
          ))}
        </ul>
        <Link href="/blog" className="w-fit font-medium underline decoration-accent decoration-2 underline-offset-4">
          See every guide
        </Link>
      </section>
    </article>
  )
}
