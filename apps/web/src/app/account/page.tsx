import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Notice } from '@/components/Notice'
import { planOf } from '@/lib/account'
import { accountsReady } from '@/lib/env'
import { currentUser, supabaseServer } from '@/lib/supabase/server'
import { unlinkDevice } from './actions'

export const metadata: Metadata = { title: 'Account', robots: { index: false } }

const date = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : ''

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string; error?: string }> }) {
  const sp = await searchParams
  if (!accountsReady()) {
    return (
      <div className="mx-auto grid max-w-2xl gap-6 px-4 py-20">
        <h1 className="font-display text-4xl tracking-tight">Account</h1>
        <Notice title="Accounts open with Pro">
          You do not need an account to use Stilltab. When Pro launches, this is where you will manage it.
        </Notice>
      </div>
    )
  }
  const user = await currentUser()
  if (!user) redirect('/login?next=/account')
  const [{ plan, subscription }, { data: devices }] = await Promise.all([
    planOf(user.id),
    (await supabaseServer()).from('devices').select('id,label,created_at,last_seen_at').order('created_at', { ascending: false }),
  ])

  return (
    <div className="mx-auto grid max-w-3xl gap-10 px-4 py-16 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl tracking-tight">Account</h1>
          <p className="mt-1 text-fg-muted">{user.email}</p>
        </div>
        <form action="/auth/signout" method="post">
          <button className="h-10 rounded-full px-4 text-sm text-fg-muted ring-1 ring-line hover:text-fg">Sign out</button>
        </form>
      </header>

      {sp.welcome && (
        <Notice title="Thank you for supporting Stilltab">
          Your plan updates in a few seconds. Link your browser below if you have not yet.
        </Notice>
      )}
      {sp.error && (
        <Notice tone="error" title="Billing is not available right now">
          Please try again in a moment, or write to us.
        </Notice>
      )}

      <section className="grid gap-5 rounded-3xl bg-surface p-7 ring-1 ring-line" aria-labelledby="plan">
        <div className="flex items-center justify-between">
          <h2 id="plan" className="font-display text-2xl">
            Plan
          </h2>
          <span className={`rounded-full px-3 py-1 text-sm font-medium ${plan === 'pro' ? 'bg-accent text-accent-fg' : 'bg-surface-2'}`}>
            {plan === 'pro' ? 'Pro' : 'Free'}
          </span>
        </div>
        {subscription ? (
          <p className="text-fg-muted">
            {subscription.scheduled_change === 'cancel'
              ? `Ends on ${date(subscription.current_period_end)}.`
              : subscription.status === 'past_due'
                ? 'Your last payment did not go through. Update your card to keep Pro.'
                : `Renews on ${date(subscription.current_period_end)}.`}
          </p>
        ) : (
          plan === 'free' && (
            <p className="text-fg-muted">Everything free stays free. Pro adds the full library, all themes and games, and more screens.</p>
          )
        )}
        <div className="flex flex-wrap gap-3">
          {subscription || plan === 'pro' ? (
            <form action="/api/paddle/portal" method="post">
              <button className="h-11 rounded-full bg-accent px-5 font-medium text-accent-fg">Manage billing</button>
            </form>
          ) : (
            <Link href="/pricing" className="inline-flex h-11 items-center rounded-full bg-accent px-5 font-medium text-accent-fg">
              See Pro
            </Link>
          )}
        </div>
      </section>

      <section className="grid gap-4" aria-labelledby="devices">
        <h2 id="devices" className="font-display text-2xl">
          Linked browsers
        </h2>
        <p className="text-sm text-fg-muted">To link one, open Stilltab’s Settings → Account and choose “Link this browser”.</p>
        {devices?.length ? (
          <ul className="divide-y divide-line rounded-3xl ring-1 ring-line">
            {devices.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-medium">{d.label}</p>
                  <p className="text-sm text-fg-subtle">
                    Linked {date(d.created_at)}
                    {d.last_seen_at && ` · last seen ${date(d.last_seen_at)}`}
                  </p>
                </div>
                <form action={unlinkDevice}>
                  <input type="hidden" name="id" value={d.id} />
                  <button className="h-9 rounded-full px-4 text-sm text-fg-muted ring-1 ring-line hover:text-fg">Unlink</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-3xl p-6 text-fg-subtle ring-1 ring-line ring-dashed">No browsers linked yet.</p>
        )}
      </section>

      <section className="grid gap-2 text-sm text-fg-muted" aria-labelledby="data">
        <h2 id="data" className="font-medium text-fg">
          Your data
        </h2>
        <p>
          We hold your email, your plan and your linked browsers. To delete your account and all of this, write to us from this address (see
          the{' '}
          <Link className="underline" href="/privacy">
            privacy policy
          </Link>
          ). Paddle keeps payment records as the law requires.
        </p>
      </section>
    </div>
  )
}
