import { NextResponse, type NextRequest } from 'next/server'
import { accountsReady } from '@/lib/env'
import { supabaseServer } from '@/lib/supabase/server'

/** POST only, so a link or image elsewhere cannot sign someone out. */
export async function POST(req: NextRequest) {
  if (accountsReady()) await (await supabaseServer()).auth.signOut()
  return NextResponse.redirect(new URL('/', req.url), { status: 303 })
}
