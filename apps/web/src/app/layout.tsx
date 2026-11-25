import type { Metadata, Viewport } from 'next'
import { Figtree, Fraunces } from 'next/font/google'
import { Nav } from '@/components/Nav'
import { Footer } from '@/components/Footer'
import { site } from '@/lib/site'
import './globals.css'

// Figtree for text and Fraunces for display: the same pair the extension uses, so the site and the product match.
const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree', display: 'swap' })
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', display: 'swap', axes: ['opsz'] })

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: 'Stilltab: a calm new tab for Chrome', template: '%s · Stilltab' },
  description: site.description,
  icons: { icon: '/brand/icon.svg', apple: '/brand/icon-512.png' },
  openGraph: { type: 'website', siteName: 'Stilltab', images: [{ url: '/shots/hero.jpg', width: 2880, height: 1800 }] },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0d1210' },
    { media: '(prefers-color-scheme: light)', color: '#f2f4ee' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${figtree.variable} ${fraunces.variable}`}>
      <body className="min-h-[100dvh] bg-bg text-fg">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-fg"
        >
          Skip to content
        </a>
        <Nav />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  )
}
