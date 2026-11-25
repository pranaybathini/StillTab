import { isLinkCode } from '@/lib/entitlement'
import { json, preflight } from '@/lib/cors'
import { accountsReady } from '@/lib/env'
import { randomToken, sha256 } from '@/lib/tokens'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const OPTIONS = preflight

/**
 * The extension asks whether its code has been approved. When it has, the code is consumed (one use) and the
 * extension receives a device token. Only the token's hash is stored, so a database leak does not leak tokens.
 */
export async function POST(req: Request) {
  if (!accountsReady()) return json(req, { status: 'unavailable' }, 503)
  const body = (await req.json().catch(() => null)) as { code?: unknown } | null
  if (!isLinkCode(body?.code)) return json(req, { error: 'bad code' }, 400)
  const db = supabaseAdmin()
  const codeHash = await sha256(body.code)
  const { data: link } = await db
    .from('device_links')
    .delete()
    .eq('code_hash', codeHash)
    .gt('expires_at', new Date().toISOString())
    .select('user_id,label')
    .maybeSingle()
  if (!link) return json(req, { status: 'pending' })
  const token = randomToken()
  const { data: device, error } = await db
    .from('devices')
    .insert({ user_id: link.user_id, label: link.label, token_hash: await sha256(token) })
    .select('id')
    .single()
  if (error) return json(req, { error: 'store' }, 500)
  return json(req, { status: 'linked', token, deviceId: device.id })
}
