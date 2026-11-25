import type { Metadata } from 'next'
import Link from 'next/link'
import { Mail, Policy } from '@/components/Policy'
import { site } from '@/lib/site'

export const metadata: Metadata = { title: 'Terms', description: 'The terms for using Stilltab and buying Pro.' }

export default function Terms() {
  return (
    <Policy title="Terms" intro="Plain terms for using the Stilltab extension and buying Pro.">
      <h2>Who we are</h2>
      <p>
        Stilltab is provided by {site.publisher} (“we”). Contact: <Mail />. By installing the extension or creating an account you agree to
        these terms.
      </p>

      <h2>Using Stilltab</h2>
      <ul>
        <li>
          The free plan is free to use for personal and work use. You may not resell, repackage or reverse engineer the extension to make a
          competing product.
        </li>
        <li>Your content (tasks, notes, settings) is yours. It stays in your browser; keep your own backups with the export feature.</li>
        <li>Websites you add as widgets and services you connect (calendar, Todoist) are run by others, under their own terms.</li>
      </ul>

      <h2>Pro</h2>
      <ul>
        <li>
          Orders are processed by Paddle.com, our online reseller and merchant of record, which also handles customer service for payments
          and returns. Paddle’s buyer terms apply to the purchase.
        </li>
        <li>
          Subscriptions renew automatically at the end of each month or year until you cancel. You can cancel any time from your account;
          Pro stays until the end of the period you paid for.
        </li>
        <li>
          Prices are shown before you pay and may include sales tax or VAT depending on where you live. We will tell you at least 30 days
          before a price change applies to your renewal.
        </li>
        <li>
          A lifetime purchase gives Pro for as long as we offer Stilltab. If we ever stop the product, we will give at least 90 days’ notice
          and keep the extension working offline.
        </li>
        <li>
          Refunds are covered in the <Link href="/refunds">refund policy</Link>.
        </li>
      </ul>

      <h2>Early access</h2>
      <p>
        While Stilltab is in early access, Pro features are open to everyone. Features may change. We will never move something that is free
        today behind Pro.
      </p>

      <h2>Accounts</h2>
      <p>
        Keep access to your email secure; it is how you sign in. You may delete your account at any time. We may close accounts used for
        fraud or abuse, and refund any unused prepaid period when we do so without fault on your side.
      </p>

      <h2>No warranty</h2>
      <p>
        Stilltab is provided “as is”. We work hard to keep it reliable and your data safe, but we cannot promise it will be free of errors
        or always available. Keep backups of anything important.
      </p>

      <h2>Liability</h2>
      <p>
        To the extent the law allows, our total liability to you is limited to the amount you paid us in the 12 months before the claim.
        Nothing in these terms limits rights you have as a consumer that cannot be limited by law.
      </p>

      <h2>Changes and law</h2>
      <p>
        We may update these terms; we will post the new date here and email account holders about important changes. These terms are
        governed by the laws of [JURISDICTION], without affecting the consumer protections of the country where you live.
      </p>
    </Policy>
  )
}
