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

const config: NextConfig = {
  transpilePackages: ['@stilltab/core'],
  poweredByHeader: false,
  images: { formats: ['image/avif', 'image/webp'] },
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
    ]
  },
}

export default config
