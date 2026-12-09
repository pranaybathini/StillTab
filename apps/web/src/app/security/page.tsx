import type { Metadata } from 'next'
import { Mail, Policy } from '@/components/Policy'

export const metadata: Metadata = { title: 'Security', description: 'How Stilltab protects your data, and how to report a vulnerability.' }

export default function Security() {
  return (
    <Policy
      title="Security"
      intro="The safest data is data we never hold. Here is how the extension and this site are built to keep it that way."
    >
      <h2>The extension</h2>
      <ul>
        <li>Your content stays in your browser. There is no Stilltab server holding your tasks or notes.</li>
        <li>
          Few permissions: storage, site icons, search and alarms at install. Everything else is asked for one feature at a time, and it
          never asks to read every website.
        </li>
        <li>
          A strict content security policy: scripts only from the extension itself, no remote code, no remote fonts or images in your custom
          CSS.
        </li>
        <li>Websites you add as widgets run in sandboxed frames with no access to the page around them.</li>
        <li>Calendar links and API tokens are kept apart from your workspace and are left out of backups and exports.</li>
        <li>Backups you import are checked against a strict schema before anything is applied.</li>
        <li>
          Data on your device is stored by Chrome without extra encryption from us. Anyone who can use your Chrome profile can read it, so
          lock your computer and sign out on shared ones. A compromised device is outside what the extension can defend against.
        </li>
        <li>Updates come only through the Chrome Web Store. The extension never downloads or runs code from elsewhere.</li>
      </ul>

      <h2>This website</h2>
      <ul>
        <li>No accounts or payments, so there is no user database to protect.</li>
        <li>Strict security headers: a content security policy, HSTS, and no framing by other sites.</li>
      </ul>

      <h2>Reporting a vulnerability</h2>
      <p>
        Please write to <Mail /> with “Security” in the subject and enough detail to reproduce the problem. We will reply within three
        working days, keep you updated, and credit you if you wish. Please do not access other people’s data, run denial-of-service tests,
        or run automated scanners against the site.
      </p>
      <p>
        In scope: the latest published version of the extension, and this website. Out of scope: other people’s services we connect to, and
        issues that need a compromised device. If you act in good faith and follow this policy, we will not take legal action against you.
        Please give us reasonable time to fix a problem before you publish it. The same details are in{' '}
        <a href="/.well-known/security.txt">security.txt</a>.
      </p>
    </Policy>
  )
}
