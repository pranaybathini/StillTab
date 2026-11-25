import { NextResponse, type NextRequest } from 'next/server'
import { safeNext } from '@/lib/entitlement'
import { accountsReady } from '@/lib/env'
import { supabaseServer } from '@/lib/supabase/server'

/** Magic-link and Google sign-in land here with a one-time code, which becomes a session cookie. */
export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url)
  const next = safeNext(searchParams.get('next'))
  const code = searchParams.get('code')
  if (!accountsReady() || !code) return NextResponse.redirect(`${origin}/login?error=link`)
  const { error } = await (await supabaseServer()).auth.exchangeCodeForSession(code)
  return NextResponse.redirect(error ? `${origin}/login?error=link` : `${origin}${next}`)
}
