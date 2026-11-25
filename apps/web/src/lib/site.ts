/** Site-wide settings. Everything deploy-specific comes from the environment (see .env.example). */
export const site = {
  name: 'Stilltab',
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
  storeUrl: process.env.NEXT_PUBLIC_CWS_URL ?? 'https://chromewebstore.google.com/',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? 'support@example.com',
  /** Shown on policy pages. Fill in before launch. */
  publisher: process.env.NEXT_PUBLIC_PUBLISHER ?? 'the Stilltab publisher',
  policiesUpdated: '25 November 2026',
  description:
    'A calm, customisable new tab for Chrome. Beautiful photos, a clock, shortcuts and small tools you place anywhere. Free, private, no account.',
}

export const formatPrice = (n: number) => `$${n.toFixed(n % 1 ? 2 : 0)}`
