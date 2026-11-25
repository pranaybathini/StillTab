import Image from 'next/image'
import Link from 'next/link'
import { AddToChrome } from './AddToChrome'

const LINKS = [
  { href: '/#features', label: 'Features' },
  { href: '/compare', label: 'Compare' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/account', label: 'Account' },
]

export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-display text-xl tracking-tight">
          <Image src="/brand/icon.svg" alt="" width={28} height={28} priority />
          Stilltab
        </Link>
        <ul className="ml-auto hidden items-center gap-1 text-sm text-fg-muted md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="rounded-full px-3 py-2 transition-colors hover:bg-surface-2 hover:text-fg">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="ml-auto md:ml-0">
          <AddToChrome size="sm" />
        </div>
      </nav>
    </header>
  )
}
