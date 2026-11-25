import { planOf } from '@/lib/account'
import { json, preflight } from '@/lib/cors'
import { accountsReady } from '@/lib/env'
import { sha256, signEntitlement } from '@/lib/tokens'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const OPTIONS = preflight

/** Exchanges a device token for a signed, 7-day statement of the plan. A removed device gets 401 and unlinks itself. */
export async function POST(req: Request) {
  if (!accountsReady()) return json(req, { error: 'unavailable' }, 503)
  const auth = req.headers.get('authorization') ?? ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return json(req, { error: 'unauthorised' }, 401)
  const db = supabaseAdmin()
  const { data: device } = await db
    .from('devices')
    .select('id,user_id')
    .eq('token_hash', await sha256(token))
    .maybeSingle()
  if (!device) return json(req, { error: 'unauthorised' }, 401)
  await db.from('devices').update({ last_seen_at: new Date().toISOString() }).eq('id', device.id)
  const { plan } = await planOf(device.user_id)
  try {
    return json(req, { plan, token: await signEntitlement({ sub: device.user_id, plan, did: device.id }) })
  } catch {
    return json(req, { error: 'signing' }, 503)
  }
}
