import type { Metadata } from 'next'
import { Mail, Policy } from '@/components/Policy'
import { site } from '@/lib/site'

export const metadata: Metadata = { title: 'Privacy', description: 'What Stilltab stores, where, and who else is involved.' }

export default function Privacy() {
  return (
    <Policy
      title="Privacy"
      intro="The short version: the extension keeps your data in your browser and has no analytics. An account exists only if you buy Pro, and it holds your plan, not your content."
    >
      <p>
        This policy covers the Stilltab Chrome extension and this website. Stilltab is published by {site.publisher} (“we”). Questions:{' '}
        <Mail />.
      </p>

      <h2>The extension</h2>
      <h3>Stored on your device</h3>
      <p>
        Your settings, layout, widgets, tasks, notes, shortcuts, focus history, photos and videos you add, and any calendar or Todoist
        secrets are stored by Chrome in this browser profile. We do not receive them. If you turn on sync, a subset of your settings is
        synced by Chrome through your own Google account; tasks, notes and secrets are never synced.
      </p>
      <h3>Services the extension contacts</h3>
      <p>Only when you use the feature that needs them, and with no cookies:</p>
      <table>
        <thead>
          <tr>
            <th>Service</th>
            <th>What it receives</th>
            <th>When</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Open-Meteo</td>
            <td>The city you search, or rounded coordinates (about 1 km)</td>
            <td>Weather widget</td>
          </tr>
          <tr>
            <td>BigDataCloud</td>
            <td>Rounded coordinates, to name the place</td>
            <td>Only after “Use my location”</td>
          </tr>
          <tr>
            <td>Wikimedia Commons</td>
            <td>A request for the day’s featured photo</td>
            <td>Only with the daily photo turned on</td>
          </tr>
          <tr>
            <td>Your calendar provider</td>
            <td>A request to the calendar link you pasted</td>
            <td>Only if you connect a calendar</td>
          </tr>
          <tr>
            <td>Todoist</td>
            <td>Your API token and task requests</td>
            <td>Only if you connect Todoist</td>
          </tr>
          <tr>
            <td>Websites you add as widgets</td>
            <td>A normal page load, as if you opened it in a tab</td>
            <td>While that widget is on the page</td>
          </tr>
          <tr>
            <td>This website (Pro only)</td>
            <td>A device token, to check your plan about once a day</td>
            <td>Only after you link the browser to an account</td>
          </tr>
        </tbody>
      </table>
      <p>Like any web request, these reach the service with your IP address. Each service has its own privacy policy.</p>
      <h3>What the extension does not do</h3>
      <ul>
        <li>No analytics, advertising, tracking or crash reporting.</li>
        <li>
          No permission to read or change the websites you visit, your history or your open tabs. Extra permissions are asked for one
          feature at a time, from a click.
        </li>
        <li>No remote code. Photos, fonts and sounds ship inside the extension.</li>
      </ul>

      <h2>Accounts and Pro</h2>
      <p>You need an account only to buy Pro. When you have one, we hold:</p>
      <ul>
        <li>
          <strong>Your email address</strong> and sign-in records, kept by our authentication provider, Supabase.
        </li>
        <li>
          <strong>Your plan</strong>: the Paddle customer and subscription ids, status and renewal date.
        </li>
        <li>
          <strong>Linked browsers</strong>: a name you choose, when it was linked and last checked, and a one-way hash of its token.
        </li>
      </ul>
      <p>We use this only to provide Pro, answer you, and meet legal and tax duties. We never sell it and never use it for advertising.</p>
      <h3>Payments</h3>
      <p>
        Paddle.com is our reseller and merchant of record. Paddle processes your payment, card details and billing address under its own
        privacy policy, and we never see your full card number. Paddle tells us your email, country, plan and payment status.
      </p>
      <h3>Who processes data for us</h3>
      <ul>
        <li>Supabase (accounts and database)</li>
        <li>Paddle (payments, tax, receipts)</li>
        <li>Vercel (hosting this website; keeps short-lived request logs including IP addresses)</li>
      </ul>
      <p>These providers may process data outside your country under standard contractual safeguards.</p>

      <h2>This website</h2>
      <p>
        No analytics or advertising cookies. When you sign in, we set the cookies needed to keep you signed in. Paddle’s checkout sets its
        own cookies when you open it.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask to see, correct, export or delete your account data at any time by writing to <Mail /> from your account’s address.
        Deleting your account removes your email, plan records and linked browsers within 30 days; Paddle keeps transaction records for as
        long as tax law requires. If you are in the EU or UK you can also complain to your data protection authority. Uninstalling the
        extension deletes everything it stored in your browser.
      </p>

      <h2>Children</h2>
      <p>Stilltab is not aimed at children under 13, and we do not knowingly hold data about them.</p>

      <h2>Changes</h2>
      <p>We will update this page and its date when anything changes, and tell account holders by email about important changes.</p>
    </Policy>
  )
}
