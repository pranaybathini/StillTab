'use client'
import { PAID_PLANS } from '@stilltab/core'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AddToChrome } from './AddToChrome'

const LINKS = [
  { href: '/#features', label: 'Features' },
  { href: '/compare', label: 'Why Stilltab' },
  ...(PAID_PLANS
    ? [
        { href: '/pricing', label: 'Pricing' },
        { href: '/account', label: 'Account' },
      ]
    : []),
  { href: '/support', label: 'Support' },
]

/** Fixed bar. Over the home page's photo it is clear glass with white text; elsewhere, and once scrolled, it is solid. */
export function Nav() {
  const home = usePathname() === '/'
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > window.innerHeight * 0.75)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const overPhoto = home && !scrolled
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,color,border-color] duration-500 ${overPhoto ? 'border-b border-white/10 bg-black/10 text-white backdrop-blur-md' : 'border-b border-line bg-bg/80 text-fg backdrop-blur-xl'}`}
    >
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
          <Image src="/brand/icon.svg" alt="" width={28} height={28} priority />
          Stilltab
        </Link>
        <ul className={`ml-auto hidden items-center gap-1 text-sm md:flex ${overPhoto ? 'text-white/80' : 'text-fg-muted'}`}>
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={`rounded-full px-3 py-2 transition-colors ${overPhoto ? 'hover:bg-white/10 hover:text-white' : 'hover:bg-surface-2 hover:text-fg'}`}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Link
            href="/support"
            className={`rounded-full px-3 py-2 text-sm transition-colors md:hidden ${overPhoto ? 'text-white/80 hover:bg-white/10 hover:text-white' : 'text-fg-muted hover:bg-surface-2 hover:text-fg'}`}
          >
            Support
          </Link>
          <a
            href="/try"
            className={`hidden rounded-full px-3 py-2 text-sm transition-colors sm:inline ${overPhoto ? 'text-white/80 hover:bg-white/10 hover:text-white' : 'text-fg-muted hover:bg-surface-2 hover:text-fg'}`}
          >
            Try it
          </a>
          <AddToChrome size="sm" onPhoto={overPhoto} />
        </div>
      </nav>
    </header>
  )
}
