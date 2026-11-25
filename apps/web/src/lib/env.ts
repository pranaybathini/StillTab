import 'server-only'

/** Server-only configuration. A missing value disables that feature with a clear message instead of crashing. */
const read = (k: string) => process.env[k]?.trim() || undefined

export const env = {
  supabaseUrl: read('NEXT_PUBLIC_SUPABASE_URL'),
  supabaseAnon: read('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
  supabaseService: read('SUPABASE_SERVICE_ROLE_KEY'),
  paddleEnv: read('NEXT_PUBLIC_PADDLE_ENV') === 'production' ? ('production' as const) : ('sandbox' as const),
  paddleApiKey: read('PADDLE_API_KEY'),
  paddleWebhookSecret: read('PADDLE_WEBHOOK_SECRET'),
  prices: {
    monthly: read('NEXT_PUBLIC_PADDLE_PRICE_MONTHLY'),
    yearly: read('NEXT_PUBLIC_PADDLE_PRICE_YEARLY'),
    lifetime: read('NEXT_PUBLIC_PADDLE_PRICE_LIFETIME'),
  },
  entitlementPrivate: read('ENTITLEMENT_PRIVATE_JWK'),
  extensionOrigins: (read('EXTENSION_ORIGINS') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^chrome-extension:\/\/[a-p]{32}$/.test(s)),
}

export const accountsReady = () => !!(env.supabaseUrl && env.supabaseAnon && env.supabaseService)
export const billingReady = () => !!(env.paddleApiKey && env.paddleWebhookSecret && env.prices.yearly)
