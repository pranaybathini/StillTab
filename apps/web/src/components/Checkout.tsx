'use client'
import { initializePaddle, type Paddle } from '@paddle/paddle-js'
import { useEffect, useState } from 'react'

type Props = { priceId?: string; userId?: string; email?: string; label: string; primary?: boolean }

/**
 * Opens Paddle's checkout overlay. Paddle is the merchant of record: it takes the payment, handles tax and sends
 * the receipt. The signed-in user's id travels as customData so the webhook can attach the purchase to the account.
 */
export function CheckoutButton({ priceId, userId, email, label, primary }: Props) {
  const [paddle, setPaddle] = useState<Paddle>()
  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN
  useEffect(() => {
    if (!token || !priceId || !userId) return
    initializePaddle({ environment: process.env.NEXT_PUBLIC_PADDLE_ENV === 'production' ? 'production' : 'sandbox', token }).then(setPaddle)
  }, [token, priceId, userId])

  const cls = `inline-flex h-12 w-full items-center justify-center rounded-full font-medium transition-transform duration-200 ease-calm active:translate-y-px disabled:opacity-50 ${primary ? 'bg-accent text-accent-fg hover:-translate-y-px' : 'bg-surface-2 text-fg hover:bg-surface'}`

  if (!token || !priceId) {
    return (
      <button type="button" disabled className={cls}>
        Opens soon
      </button>
    )
  }
  if (!userId) {
    return (
      <a href="/login?next=/pricing" className={cls}>
        Sign in to {label.toLowerCase()}
      </a>
    )
  }
  return (
    <button
      type="button"
      disabled={!paddle}
      className={cls}
      onClick={() =>
        paddle?.Checkout.open({
          items: [{ priceId, quantity: 1 }],
          customData: { user_id: userId },
          ...(email ? { customer: { email } } : {}),
          settings: {
            successUrl: `${window.location.origin}/account?welcome=1`,
            theme: window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
          },
        })
      }
    >
      {label}
    </button>
  )
}
