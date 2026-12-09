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

      <h2>Licence</h2>
      <p>
        We give you a free, non-exclusive, non-transferable, revocable licence to install and use the extension and the online demo for your
        own personal or work use. The software, name and design stay ours or our licensors’; photos and sounds keep the licences of their
        creators.
      </p>

      <h2>Using Stilltab</h2>
      <ul>
        <li>You must be at least 13. If you are under the age of majority where you live, ask a parent or guardian first.</li>
        <li>
          You may not resell, repackage or reverse engineer the extension to make a competing product, remove its credits, or use it to
          break the law or other people’s rights.
        </li>
        <li>Do not use the website or extension to overload, attack or scrape Stilltab or the services it connects to.</li>
        <li>Your content (tasks, notes, settings) is yours. It stays in your browser; keep your own backups with the export feature.</li>
        <li>
          Websites you add as widgets and services you connect (Open-Meteo, BigDataCloud, Wikimedia Commons, Todoist, your calendar
          provider) are run by others, under their own terms. We are not responsible for them or their content.
        </li>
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

      <h2>Ending</h2>
      <p>
        You can stop at any time by uninstalling the extension, which deletes what it stored in your browser. We may suspend or end access
        to the website or demo, and the licence ends if you break these terms. The sections on warranty and liability survive.
      </p>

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
      <p>
        We may update these terms and will post the new date here. If you keep using Stilltab after a change, you accept the new terms. The
        consumer protections of the country where you live still apply.
      </p>

      <h2>General</h2>
      <p>
        These terms are the whole agreement between you and us about Stilltab. If a part is found unenforceable, the rest still applies. Not
        enforcing a part right away does not waive it. Chrome and Google are trademarks of Google LLC; Stilltab is not affiliated with or
        endorsed by Google.
      </p>
      <p>
        These terms are governed by the laws of India. Courts in Telangana have jurisdiction over disputes, without limiting any rights you
        have as a consumer under the law of the country where you live.
      </p>
    </Policy>
  )
}
