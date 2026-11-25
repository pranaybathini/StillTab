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
      </ul>

      <h2>Accounts and payments</h2>
      <ul>
        <li>No passwords: sign-in is by email link or Google.</li>
        <li>Paddle handles all card data. We never see or store card numbers.</li>
        <li>Every payment notification is verified with Paddle’s signature and handled once, so it cannot be forged or replayed.</li>
        <li>Database rows are locked to their owner with row-level security. Linked browser tokens are stored only as one-way hashes.</li>
        <li>Your plan reaches the extension as a short-lived signed statement, which the extension checks with a key built into it.</li>
        <li>This site sends strict security headers: a content security policy, HSTS, and no framing by other sites.</li>
      </ul>

      <h2>Reporting a vulnerability</h2>
      <p>
        Please write to <Mail /> with “Security” in the subject and enough detail to reproduce the problem. We will reply within three
        working days, keep you updated, and credit you if you wish. Please do not access other people’s data, run denial-of-service tests,
        or use automated scanners against payment flows.
      </p>
    </Policy>
  )
}
