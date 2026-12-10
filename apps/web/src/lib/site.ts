import { PROJECT } from '@stilltab/core'

/** Site-wide settings. Everything deploy-specific comes from the environment (see .env.example). */
export const site = {
  name: 'Stilltab',
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.NODE_ENV === 'production' ? PROJECT.siteUrl : 'http://localhost:3000')).replace(
    /\/$/,
    '',
  ),
  storeUrl: process.env.NEXT_PUBLIC_CWS_URL ?? 'https://chromewebstore.google.com/',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? PROJECT.supportEmail,
  /** Shown on policy pages. */
  publisher: process.env.NEXT_PUBLIC_PUBLISHER ?? PROJECT.publisher,
  donateUrl: PROJECT.donateUrl,
  /** The developer's own site. Stilltab is a personal project. */
  homeUrl: 'https://pranaybathini.com',
  homeHost: 'pranaybathini.com',
  policiesUpdated: '10 December 2026',
  description:
    'A calm, customisable new tab for Chrome. Beautiful photos, a clock, shortcuts and small tools you place anywhere. Free, private, no account.',
}

/** A ready-to-open email to the developer. */
export const mailTo = (subject: string) => `mailto:${site.supportEmail}?subject=${encodeURIComponent(subject)}`

export const formatPrice = (n: number) => `$${n.toFixed(n % 1 ? 2 : 0)}`
