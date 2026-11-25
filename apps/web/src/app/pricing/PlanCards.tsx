'use client'
import { Check } from '@phosphor-icons/react'
import { useState } from 'react'
import { PRICES } from '@stilltab/core'
import { AddToChrome } from '@/components/AddToChrome'
import { CheckoutButton } from '@/components/Checkout'
import { formatPrice } from '@/lib/site'

type Props = { userId?: string; email?: string; prices: { monthly?: string; yearly?: string; lifetime?: string } }

const FREE = [
  'Clock, search, shortcuts and folders',
  'All everyday widgets',
  'Two screens, free layout',
  'Daily Sudoku and daily word',
  'Backups, export and sync',
]
const PRO = [
  'The full photo library, videos and live scenes',
  'Every theme, widget style and clock font',
  'Up to five screens and several profiles',
  'Unlimited widget copies and websites',
  'Every game and soundscape, custom CSS',
]

export function PlanCards({ userId, email, prices }: Props) {
  const [yearly, setYearly] = useState(true)
  const perMonth = yearly ? PRICES.yearly / 12 : PRICES.monthly
  return (
    <div className="grid gap-6">
      <div role="radiogroup" aria-label="Billing period" className="flex w-fit gap-1 rounded-full bg-surface-2 p-1 text-sm">
        {[
          { v: true, l: 'Yearly', hint: `save ${Math.round((1 - PRICES.yearly / (PRICES.monthly * 12)) * 100)}%` },
          { v: false, l: 'Monthly', hint: '' },
        ].map((o) => (
          <button
            key={o.l}
            type="button"
            role="radio"
            aria-checked={yearly === o.v}
            onClick={() => setYearly(o.v)}
            className="h-9 rounded-full px-4 font-medium text-fg-muted transition-colors aria-checked:bg-accent aria-checked:text-accent-fg"
          >
            {o.l}
            {o.hint && <span className="ml-1.5 opacity-75">{o.hint}</span>}
          </button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <Card title="Free" price="$0" note="For good. No account." items={FREE} action={<AddToChrome />} />
        <Card
          title="Pro"
          highlight
          price={formatPrice(Math.floor(perMonth * 100) / 100)}
          per="/ month"
          note={yearly ? `${formatPrice(PRICES.yearly)} billed yearly` : 'Billed monthly, cancel any time'}
          items={PRO}
          action={
            <CheckoutButton primary label="Get Pro" priceId={yearly ? prices.yearly : prices.monthly} userId={userId} email={email} />
          }
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-surface p-6 ring-1 ring-line">
        <div>
          <p className="font-medium">Founding lifetime</p>
          <p className="text-sm text-fg-muted">
            Pay once, {formatPrice(PRICES.lifetime)}, and keep Pro for the life of the product. Limited to early supporters.
          </p>
        </div>
        <div className="w-full sm:w-56">
          <CheckoutButton label="Buy lifetime" priceId={prices.lifetime} userId={userId} email={email} />
        </div>
      </div>
    </div>
  )
}

function Card(p: {
  title: string
  price: string
  per?: string
  note: string
  items: string[]
  action: React.ReactNode
  highlight?: boolean
}) {
  return (
    <div
      className={`grid content-between gap-8 rounded-3xl p-8 ring-1 ${p.highlight ? 'bg-surface shadow-soft ring-accent/40' : 'ring-line'}`}
    >
      <div className="grid gap-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-3xl">{p.title}</h2>
          {p.highlight && (
            <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">Free during early access</span>
          )}
        </div>
        <p>
          <span className="font-display text-5xl tracking-tight">{p.price}</span>
          {p.per && <span className="ml-1 text-fg-muted">{p.per}</span>}
          <span className="mt-1 block text-sm text-fg-subtle">{p.note}</span>
        </p>
        <ul className="grid gap-3">
          {p.items.map((i) => (
            <li key={i} className="flex gap-3 text-fg-muted">
              <Check size={18} weight="bold" className="mt-0.5 shrink-0 text-accent" aria-hidden />
              {i}
            </li>
          ))}
        </ul>
      </div>
      {p.action}
    </div>
  )
}
