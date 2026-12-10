import Image from 'next/image'
import Link from 'next/link'
import { shotSize, shotSrc, type Feature } from '@/content'

/** A feature as a card: its real screenshot, its name and one line. The whole card is the link. */
export function FeatureCard({ feature, priority = false }: { feature: Feature; priority?: boolean }) {
  const { width, height } = shotSize(feature.slug)
  return (
    <Link
      href={`/blog/${feature.slug}`}
      className="group grid h-full content-start overflow-hidden rounded-[22px] bg-surface ring-1 ring-line transition-[transform,box-shadow] duration-300 ease-calm hover:-translate-y-0.5 hover:shadow-soft"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-surface-2">
        <Image
          src={shotSrc(feature.slug)}
          alt=""
          width={width}
          height={height}
          sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 92vw"
          priority={priority}
          className="size-full object-cover object-top transition-transform duration-500 ease-calm group-hover:scale-[1.03]"
        />
      </div>
      <div className="grid gap-1.5 p-5">
        <h3 className="text-lg font-semibold tracking-[-0.02em]">{feature.name}</h3>
        <p className="line-clamp-3 text-[0.95rem] leading-relaxed text-fg-muted">{feature.description}</p>
      </div>
    </Link>
  )
}
