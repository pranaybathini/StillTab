import type { Metadata, Viewport } from 'next'
import { Figtree } from 'next/font/google'
import { Nav } from '@/components/Nav'
import { Footer } from '@/components/Footer'
import { GoogleAnalytics } from '@/components/GoogleAnalytics'
import { site } from '@/lib/site'
import './globals.css'

// Figtree, the extension's own text face, for everything: one modern sans family.
const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: 'Stilltab: a calm new tab for Chrome', template: '%s · Stilltab' },
  description: site.description,
  alternates: { canonical: './' },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48', type: 'image/x-icon' },
      { url: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
      { url: '/brand/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
    apple: '/brand/icon-512.png',
  },
  openGraph: { type: 'website', siteName: 'Stilltab', images: [{ url: '/shots/hero.jpg', width: 2880, height: 1800 }] },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = {
  themeColor: [{ color: '#0b0d0c' }],
}

const THEME_SCRIPT = `try{var t=localStorage.getItem('stilltab-theme');if(t==='light'||t==='dark'||t==='paper')document.documentElement.dataset.theme=t}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={figtree.variable} suppressHydrationWarning>
      <head>
        {/* Sets the saved theme before first paint, so a chosen theme never flashes the wrong one. */}
        <script>{THEME_SCRIPT}</script>
      </head>
      <body className="min-h-[100dvh] bg-bg text-fg">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-fg"
        >
          Skip to content
        </a>
        <Nav />
        <main id="main" className="pt-16">
          {children}
        </main>
        <Footer />
        <GoogleAnalytics />
      </body>
    </html>
  )
}
