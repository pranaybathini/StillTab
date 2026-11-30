import { PAID_PLANS } from '@stilltab/core'
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

/**
 * While paid plans are off, the pricing, account and billing routes answer 404. Otherwise this keeps the Supabase
 * session cookie fresh on account pages, and does nothing until Supabase is configured.
 */
export async function proxy(req: NextRequest) {
  if (!PAID_PLANS) return NextResponse.rewrite(new URL('/_not-found', req.url), { status: 404 })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  let res = NextResponse.next({ request: req })
  if (!url || !anon || /^\/(pricing|refunds|api)/.test(req.nextUrl.pathname)) return res
  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value))
        res = NextResponse.next({ request: req })
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options))
      },
    },
  })
  await supabase.auth.getUser()
  return res
}

export const config = { matcher: ['/account/:path*', '/link/:path*', '/login', '/auth/:path*', '/pricing', '/refunds', '/api/:path*'] }
