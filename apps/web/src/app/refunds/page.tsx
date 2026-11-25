import type { Metadata } from 'next'
import { Mail, Policy } from '@/components/Policy'

export const metadata: Metadata = { title: 'Refunds', description: 'Our refund policy for Stilltab Pro.' }

export default function Refunds() {
  return (
    <Policy title="Refunds" intro="If Pro is not for you, ask within 14 days and we will refund you in full. No reasons needed.">
      <h2>The policy</h2>
      <ul>
        <li>
          <strong>First purchase, any plan</strong>: a full refund on request within 14 days of payment.
        </li>
        <li>
          <strong>Renewals</strong>: a full refund on request within 14 days of a yearly renewal. Monthly renewals are not refunded, but you
          can cancel any time and keep Pro until the period ends.
        </li>
        <li>
          <strong>Lifetime</strong>: a full refund on request within 14 days of purchase.
        </li>
        <li>If something we promised does not work and we cannot fix it, write to us at any time and we will make it right.</li>
      </ul>

      <h2>How to ask</h2>
      <p>
        Write to <Mail /> from the address on your account, or reply to your Paddle receipt. Payments are handled by Paddle.com, our
        merchant of record, so the refund comes from Paddle to your original payment method, usually within 5 to 10 business days.
      </p>

      <h2>After a refund</h2>
      <p>
        Your account returns to the free plan. Nothing you created is lost: everything free stays free, and your data is in your browser.
      </p>

      <h2>Your legal rights</h2>
      <p>
        This policy adds to, and does not replace, any rights you have under consumer law where you live, including the EU and UK right to
        withdraw from a purchase.
      </p>
    </Policy>
  )
}
