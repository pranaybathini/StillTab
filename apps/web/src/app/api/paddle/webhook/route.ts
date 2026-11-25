import { EventName, type EventEntity } from '@paddle/paddle-node-sdk'
import { NextResponse } from 'next/server'
import { billingReady, env } from '@/lib/env'
import { paddle } from '@/lib/paddle'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const runtime = 'nodejs'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const userIdOf = (custom: unknown): string | null => {
  const id = (custom as { user_id?: unknown } | null)?.user_id
  return typeof id === 'string' && UUID.test(id) ? id : null
}

/**
 * Paddle Billing webhooks. The body is verified against Paddle-Signature (HMAC with the endpoint secret, with
 * replay protection on the timestamp) before anything is read. Each event is recorded once by id, so retries are
 * harmless. The user is identified by the customData.user_id set at checkout, which only the signed-in site sets.
 */
export async function POST(req: Request) {
  if (!billingReady()) return NextResponse.json({ error: 'billing not configured' }, { status: 503 })
  const signature = req.headers.get('paddle-signature') ?? ''
  const body = await req.text()
  if (!signature || body.length > 1_000_000) return NextResponse.json({ error: 'bad request' }, { status: 400 })

  let event: EventEntity
  try {
    event = await paddle().webhooks.unmarshal(body, env.paddleWebhookSecret!, signature)
  } catch {
    return NextResponse.json({ error: 'invalid signature' }, { status: 401 })
  }

  const db = supabaseAdmin()
  const { error: dup } = await db.from('webhook_events').insert({ id: event.eventId, type: event.eventType, occurred_at: event.occurredAt })
  if (dup) {
    // 23505: already handled. Anything else: let Paddle retry.
    return dup.code === '23505' ? NextResponse.json({ ok: true, duplicate: true }) : NextResponse.json({ error: 'store' }, { status: 500 })
  }

  try {
    switch (event.eventType) {
      case EventName.SubscriptionCreated:
      case EventName.SubscriptionUpdated:
      case EventName.SubscriptionActivated:
      case EventName.SubscriptionCanceled:
      case EventName.SubscriptionPastDue:
      case EventName.SubscriptionPaused:
      case EventName.SubscriptionResumed:
      case EventName.SubscriptionTrialing: {
        const s = event.data
        const userId = userIdOf(s.customData) ?? (await userForCustomer(s.customerId))
        if (!userId) break
        await db.from('customers').upsert({ user_id: userId, paddle_customer_id: s.customerId }, { onConflict: 'user_id' })
        // Only apply an update if it is newer than what is stored (Paddle may deliver out of order).
        const { data: existing } = await db.from('subscriptions').select('event_at').eq('id', s.id).maybeSingle()
        if (existing && Date.parse(existing.event_at) > Date.parse(event.occurredAt)) break
        await db.from('subscriptions').upsert({
          id: s.id,
          user_id: userId,
          status: s.status,
          price_id: s.items[0]?.price?.id ?? null,
          current_period_end: s.currentBillingPeriod?.endsAt ?? null,
          scheduled_change: s.scheduledChange?.action ?? null,
          event_at: event.occurredAt,
          updated_at: new Date().toISOString(),
        })
        break
      }
      case EventName.TransactionCompleted: {
        const t = event.data
        // One-time (lifetime) purchases have no subscription.
        if (t.subscriptionId) break
        const isLifetime = t.items.some((i) => i.price?.id && i.price.id === env.prices.lifetime)
        const userId = userIdOf(t.customData) ?? (t.customerId ? await userForCustomer(t.customerId) : null)
        if (!isLifetime || !userId) break
        if (t.customerId)
          await db.from('customers').upsert({ user_id: userId, paddle_customer_id: t.customerId }, { onConflict: 'user_id' })
        await db.from('lifetime_purchases').upsert({ transaction_id: t.id, user_id: userId })
        break
      }
      case EventName.AdjustmentCreated:
      case EventName.AdjustmentUpdated: {
        // A full refund or chargeback of a lifetime purchase removes it.
        const a = event.data
        if (a.status === 'approved' && (a.action === 'refund' || a.action === 'chargeback') && a.type === 'full') {
          await db.from('lifetime_purchases').delete().eq('transaction_id', a.transactionId)
        }
        break
      }
    }
  } catch {
    await db.from('webhook_events').delete().eq('id', event.eventId)
    return NextResponse.json({ error: 'handler' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}

async function userForCustomer(customerId: string) {
  const { data } = await supabaseAdmin().from('customers').select('user_id').eq('paddle_customer_id', customerId).maybeSingle()
  return data?.user_id ?? null
}
