import { PAID_PLANS } from '@stilltab/core'
import Image from 'next/image'
import Link from 'next/link'
import { mailTo, site } from '@/lib/site'

const COLS = [
  {
    title: 'Product',
    links: [
      ['/#features', 'Features'],
      ['/blog', 'Blog'],
      ['/compare', 'Why Stilltab'],
      ['/support', 'Support'],
      ...(PAID_PLANS
        ? ([
            ['/pricing', 'Pricing'],
            ['/account', 'Account'],
          ] as const)
        : []),
    ],
  },
  {
    title: 'Policies',
    links: [
      ['/privacy', 'Privacy'],
      ['/terms', 'Terms'],
      ...(PAID_PLANS ? ([['/refunds', 'Refunds']] as const) : []),
      ['/security', 'Security'],
    ],
  },
]

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr]">
        <div className="grid content-start gap-5">
          <Link href="/" className="flex w-fit items-center gap-2.5 font-display text-xl">
            <Image src="/brand/icon.svg" alt="" width={26} height={26} />
            Stilltab
          </Link>
          <p className="max-w-[36ch] text-fg-muted">
            A calm new tab for Chrome. A personal project by{' '}
            <a href={site.homeUrl} className="text-fg underline decoration-accent decoration-2 underline-offset-4">
              {site.homeHost}
            </a>
            , and completely free.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/support"
              className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-sm font-medium text-accent-fg transition-transform duration-200 ease-calm hover:-translate-y-px active:translate-y-px"
            >
              Support Stilltab
            </Link>
            <a
              href={mailTo('Stilltab feature request')}
              className="inline-flex h-11 items-center rounded-full px-5 text-sm font-medium ring-1 ring-line transition-[transform,background-color] duration-200 ease-calm hover:-translate-y-px hover:bg-surface active:translate-y-px"
            >
              Request a feature
            </a>
          </div>
        </div>
        {COLS.map((c) => (
          <div key={c.title} className="grid content-start gap-3.5">
            <p className="text-sm font-medium text-fg">{c.title}</p>
            {c.links.map(([href, label]) => (
              <Link key={href} href={href} className="text-fg-muted transition-colors hover:text-fg">
                {label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-sm text-fg-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Made by Pranay Bathini. Questions or bugs:{' '}
            <a href={mailTo('Stilltab feedback')} className="underline decoration-accent underline-offset-4 hover:text-fg">
              email me
            </a>
            .
          </p>
          <p>Chrome is a trademark of Google LLC.</p>
        </div>
      </div>
    </footer>
  )
}
