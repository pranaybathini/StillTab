import { NextResponse, type NextRequest } from 'next/server'
import { accountsReady, billingReady } from '@/lib/env'
import { paddle } from '@/lib/paddle'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { currentUser } from '@/lib/supabase/server'

/** Opens Paddle's customer portal (change plan, update card, cancel, invoices) for the signed-in user. */
export async function POST(req: NextRequest) {
  if (!accountsReady() || !billingReady()) return NextResponse.redirect(new URL('/account?error=billing', req.url), { status: 303 })
  const user = await currentUser()
  if (!user) return NextResponse.redirect(new URL('/login?next=/account', req.url), { status: 303 })
  const { data } = await supabaseAdmin().from('customers').select('paddle_customer_id').eq('user_id', user.id).maybeSingle()
  if (!data) return NextResponse.redirect(new URL('/pricing', req.url), { status: 303 })
  try {
    const session = await paddle().customerPortalSessions.create(data.paddle_customer_id)
    return NextResponse.redirect(session.urls.general.overview, { status: 303 })
  } catch {
    return NextResponse.redirect(new URL('/account?error=portal', req.url), { status: 303 })
  }
}
