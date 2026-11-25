import 'server-only'
import { planFor, type Plan } from './entitlement'
import { supabaseAdmin } from './supabase/admin'

/** The user's plan, computed from what Paddle's webhooks recorded. */
export async function planOf(
  userId: string,
): Promise<{
  plan: Plan
  subscription?: { id: string; status: string; current_period_end: string | null; scheduled_change: string | null; price_id: string | null }
}> {
  const db = supabaseAdmin()
  const [{ data: subs }, { count }] = await Promise.all([
    db
      .from('subscriptions')
      .select('id,status,current_period_end,scheduled_change,price_id')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false }),
    db.from('lifetime_purchases').select('transaction_id', { count: 'exact', head: true }).eq('user_id', userId),
  ])
  return { plan: planFor(subs ?? [], (count ?? 0) > 0), subscription: subs?.[0] }
}
