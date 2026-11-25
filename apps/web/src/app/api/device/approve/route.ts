import { NextResponse, type NextRequest } from 'next/server'
import { isLinkCode } from '@/lib/entitlement'
import { accountsReady } from '@/lib/env'
import { sha256 } from '@/lib/tokens'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { currentUser } from '@/lib/supabase/server'

/**
 * The signed-in user approves linking the extension that showed them a code. Same-origin form POST only (the CSP's
 * form-action and the Origin check below stop other sites from submitting it). Codes expire after 10 minutes.
 */
export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin')
  if (origin && origin !== new URL(req.url).origin) return new NextResponse('forbidden', { status: 403 })
  if (!accountsReady()) return NextResponse.redirect(new URL('/account?error=accounts', req.url), { status: 303 })
  const user = await currentUser()
  const form = await req.formData()
  const code = form.get('code')
  if (!isLinkCode(code)) return NextResponse.redirect(new URL('/link?error=code', req.url), { status: 303 })
  if (!user) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(`/link?code=${code}`)}`, req.url), { status: 303 })
  const label = String(form.get('label') ?? 'Chrome').slice(0, 60)
  const { error } = await supabaseAdmin()
    .from('device_links')
    .upsert(
      { code_hash: await sha256(code), user_id: user.id, label, expires_at: new Date(Date.now() + 10 * 60_000).toISOString() },
      { onConflict: 'code_hash', ignoreDuplicates: true },
    )
  return NextResponse.redirect(new URL(error ? '/link?error=save' : '/link?done=1', req.url), { status: 303 })
}
