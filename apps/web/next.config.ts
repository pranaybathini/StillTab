import type { NextConfig } from 'next'

const paddleHosts = 'https://*.paddle.com https://cdn.paddle.com https://sandbox-buy.paddle.com https://buy.paddle.com'
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''

/**
 * Security headers for every page. Scripts only from this site and Paddle's checkout; frames only from Paddle;
 * no plugins; the site cannot be framed by others (clickjacking).
 */
const csp = [
  "default-src 'self'",
  // Next.js inline bootstrap needs 'unsafe-inline' unless nonces are wired up (see SECURITY-AUDIT.md, W-3).
  `script-src 'self' 'unsafe-inline' ${paddleHosts}${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${paddleHosts}`,
  "font-src 'self'",
  `connect-src 'self' ${supabase} ${paddleHosts}`,
  `frame-src ${paddleHosts}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests',
].join('; ')

/**
 * The online demo at /try: the extension's own web build (`npm run build:demo -w @stilltab/extension`, written to
 * public/try). It needs what the new tab itself needs (weather, the daily photo, bundled media) and nothing from
 * the site (no Paddle, no Supabase), so it gets its own, narrower list. It never sees the visitor's account.
 */
const demoCsp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://upload.wikimedia.org https://thumb.wikimedia.org",
  "media-src 'self' blob:",
  "font-src 'self'",
  "connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com https://api-bdc.io https://commons.wikimedia.org https://upload.wikimedia.org https://thumb.wikimedia.org",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://www.google.com https://duckduckgo.com https://www.bing.com https://www.ecosia.org",
  'upgrade-insecure-requests',
].join('; ')

const config: NextConfig = {
  transpilePackages: ['@stilltab/core'],
  poweredByHeader: false,
  images: { formats: ['image/avif', 'image/webp'] },
  // public/try/index.html answers /try (Next does not serve index.html for a folder on its own; /try/ redirects here).
  async rewrites() {
    return [{ source: '/try', destination: '/try/index.html' }]
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://buy.paddle.com" "https://sandbox-buy.paddle.com")',
          },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
        ],
      },
      // Later entries win for the same header, so these replace the site-wide values on the demo.
      {
        source: '/try/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: demoCsp },
          // Weather's "Use my location" is the only browser permission the demo can ask for.
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=()' },
        ],
      },
      {
        source: '/try',
        headers: [
          { key: 'Content-Security-Policy', value: demoCsp },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=()' },
        ],
      },
    ]
  },
}

export default config
