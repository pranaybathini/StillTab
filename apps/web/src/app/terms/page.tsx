import type { Metadata } from 'next'
import { Mail, Policy } from '@/components/Policy'
import { site } from '@/lib/site'

export const metadata: Metadata = { title: 'Terms', description: 'The terms for using Stilltab.' }

export default function Terms() {
  return (
    <Policy title="Terms" intro="Plain terms for using the Stilltab extension and this website.">
      <h2>Who we are</h2>
      <p>
        Stilltab is a personal project by {site.publisher} (“we”). Contact: <Mail />. By installing the extension or using the online demo
        you agree to these terms.
      </p>

      <h2>Using Stilltab</h2>
      <ul>
        <li>
          Stilltab is free to use for personal and work use. You may not resell, repackage or reverse engineer the extension to make a
          competing product.
        </li>
        <li>Your content (tasks, notes, settings) is yours. It stays in your browser; keep your own backups with the export feature.</li>
        <li>Websites you add as widgets and services you connect (calendar, Todoist) are run by others, under their own terms.</li>
      </ul>

      <h2>Free features and donations</h2>
      <ul>
        <li>Donations are voluntary. They buy nothing and unlock nothing.</li>
        <li>
          We may offer paid extras later. Features that are free today will not move behind a payment, and these terms will be updated
          first.
        </li>
        <li>Features may change, and we may stop offering Stilltab.</li>
      </ul>

      <h2>No warranty</h2>
      <p>
        Stilltab is provided “as is”. We work hard to keep it reliable and your data safe, but we cannot promise it will be free of errors
        or always available. Keep backups of anything important.
      </p>

      <h2>Liability</h2>
      <p>
        To the extent the law allows, we are not liable for loss arising from your use of Stilltab. Nothing in these terms limits rights you
        have as a consumer that cannot be limited by law.
      </p>

      <h2>Changes</h2>
      <p>We may update these terms and will post the new date here. The consumer protections of the country where you live still apply.</p>
    </Policy>
  )
}
