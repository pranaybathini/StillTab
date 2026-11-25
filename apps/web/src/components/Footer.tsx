import Image from 'next/image'
import Link from 'next/link'
import { site } from '@/lib/site'

const COLS = [
  {
    title: 'Product',
    links: [
      ['/#features', 'Features'],
      ['/compare', 'Compare'],
      ['/pricing', 'Pricing'],
      ['/account', 'Account'],
    ],
  },
  {
    title: 'Policies',
    links: [
      ['/privacy', 'Privacy'],
      ['/terms', 'Terms'],
      ['/refunds', 'Refunds'],
      ['/security', 'Security'],
    ],
  },
] as const

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div className="grid content-start gap-3">
          <Link href="/" className="flex items-center gap-2.5 font-display text-xl">
            <Image src="/brand/icon.svg" alt="" width={26} height={26} />
            Stilltab
          </Link>
          <p className="max-w-[40ch] text-sm text-fg-muted">
            A calm new tab for Chrome. Your data stays on your device unless you choose otherwise.
          </p>
          <a
            href={`mailto:${site.supportEmail}`}
            className="text-sm text-fg-muted underline decoration-accent underline-offset-4 hover:text-fg"
          >
            {site.supportEmail}
          </a>
        </div>
        {COLS.map((c) => (
          <div key={c.title} className="grid content-start gap-3 text-sm">
            <p className="font-medium text-fg">{c.title}</p>
            {c.links.map(([href, label]) => (
              <Link key={href} href={href} className="text-fg-muted hover:text-fg">
                {label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <p className="mx-auto max-w-7xl px-4 pb-10 text-xs text-fg-subtle sm:px-6">
        Chrome is a trademark of Google LLC. Other product names are trademarks of their owners and are used only to compare.
      </p>
    </footer>
  )
}
