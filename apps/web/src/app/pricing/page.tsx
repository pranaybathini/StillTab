import type { Metadata } from 'next'
import { PLAN_FEATURES } from '@stilltab/core'
import { Check, Minus } from '@phosphor-icons/react/dist/ssr'
import { accountsReady, env } from '@/lib/env'
import { currentUser } from '@/lib/supabase/server'
import { PlanCards } from './PlanCards'

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Stilltab is free for the essentials. Pro adds the full library, every theme and game, and more screens.',
}

const FAQ = [
  ['Will anything free become paid?', 'No. Everything on the free plan stays free, including backups, export and sync. Pro only adds.'],
  [
    'What happens during early access?',
    'Every Pro feature is open to everyone and marked “Pro”. Buying now locks in the price and supports the work.',
  ],
  [
    'Do I need an account?',
    'Only for Pro, and it holds your plan and linked browsers. Your tasks, notes and settings stay in your browser.',
  ],
  [
    'Who handles payment?',
    'Paddle, our reseller and merchant of record. They take the payment, handle sales tax and VAT, and send your receipts.',
  ],
  [
    'Can I cancel or get a refund?',
    'Cancel any time from your account; Pro stays until the end of the period you paid for. See the refund policy for the details.',
  ],
] as const

export default async function PricingPage() {
  const user = accountsReady() ? await currentUser() : null
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <header className="mb-12 grid max-w-3xl gap-5">
        <h1 className="font-display text-[clamp(2.4rem,5vw,4rem)] leading-[1.05] tracking-tight">
          Free for the essentials. Pro when you want more.
        </h1>
        <p className="text-fg-muted">
          No ads, no data sold, no feature taken away. Pro pays for the photos, the games and the time to make them.
        </p>
      </header>
      <PlanCards userId={user?.id} email={user?.email} prices={env.prices} />

      <section className="mt-24" aria-labelledby="all-features">
        <h2 id="all-features" className="mb-8 font-display text-3xl">
          Everything in each plan
        </h2>
        <div className="overflow-x-auto rounded-3xl ring-1 ring-line">
          <table className="w-full min-w-[560px] text-left">
            <thead className="bg-surface text-sm">
              <tr>
                <th scope="col" className="p-4 font-medium text-fg-muted">
                  Feature
                </th>
                <th scope="col" className="w-1/4 p-4 font-medium">
                  Free
                </th>
                <th scope="col" className="w-1/4 p-4 font-semibold text-accent">
                  Pro
                </th>
              </tr>
            </thead>
            {PLAN_FEATURES.map((g) => (
              <tbody key={g.group} className="divide-y divide-line">
                <tr>
                  <th
                    colSpan={3}
                    scope="colgroup"
                    className="bg-surface-2/60 px-4 pt-6 pb-2 text-xs font-semibold tracking-wide text-fg-subtle uppercase"
                  >
                    {g.group}
                  </th>
                </tr>
                {g.rows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row" className="p-4 font-normal text-fg-muted">
                      {r.label}
                    </th>
                    <td className="p-4 text-sm">
                      <Val v={r.free} />
                    </td>
                    <td className="p-4 text-sm">
                      <Val v={r.pro} />
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </section>

      <section className="mt-24 grid gap-10 lg:grid-cols-[1fr_2fr]" aria-labelledby="faq">
        <h2 id="faq" className="font-display text-3xl">
          Questions
        </h2>
        <dl className="divide-y divide-line">
          {FAQ.map(([q, a]) => (
            <div key={q} className="grid gap-2 py-5 first:pt-0">
              <dt className="font-medium">{q}</dt>
              <dd className="text-fg-muted">{a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}

function Val({ v }: { v: string | boolean }) {
  if (v === true) return <Check size={18} weight="bold" className="text-accent" aria-label="Included" />
  if (v === false) return <Minus size={18} className="text-fg-subtle" aria-label="Not included" />
  return <span>{v}</span>
}
