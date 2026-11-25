import type { Metadata } from 'next'
import { AddToChrome } from '@/components/AddToChrome'
import { COMPARED_ON } from '@/lib/competitors'
import { site } from '@/lib/site'
import { CompareTabs } from './CompareTabs'

export const metadata: Metadata = {
  title: 'Compare',
  description: 'Stilltab beside Momentum, Dashy, Bonjourr and Tabliss: privacy, layout, widgets, games and price.',
}

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <header className="mb-12 grid gap-5 md:grid-cols-[1.2fr_1fr] md:items-end">
        <h1 className="font-display text-[clamp(2.4rem,5vw,4rem)] leading-[1.05] tracking-tight">
          All good new tabs. Here is how they differ.
        </h1>
        <p className="max-w-[50ch] text-fg-muted">
          Each of these is well made, and some will suit you better. We compare what matters day to day: privacy, layout, tools and price.
        </p>
      </header>
      <CompareTabs />
      <p className="mt-10 max-w-[80ch] text-sm text-fg-subtle">
        Compared using each product’s public store listing and website in {COMPARED_ON}. “Partly” means the feature exists in a limited form
        or depends on settings; “Paid plan” means it needs their subscription. Products change often: if something here is out of date,
        write to{' '}
        <a className="underline" href={`mailto:${site.supportEmail}`}>
          {site.supportEmail}
        </a>{' '}
        and we will correct it. Product names are trademarks of their owners.
      </p>
      <div className="mt-14">
        <AddToChrome />
      </div>
    </div>
  )
}
