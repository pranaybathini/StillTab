import type { Metadata } from 'next'
import { Mail, Policy } from '@/components/Policy'
import { site } from '@/lib/site'

export const metadata: Metadata = { title: 'Privacy', description: 'What Stilltab stores, where, and who else is involved.' }

export default function Privacy() {
  return (
    <Policy
      title="Privacy"
      intro="The short version: there are no accounts, the extension keeps your data in your browser, and there is no analytics."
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
      <p>
        Only for the feature that needs them, and with no cookies. All are off until you use them, except weather: it is on when you
        install, and finds an approximate city from your browser’s time zone. Turn the Weather widget off to stop it.
      </p>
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
            <td>The city named by your time zone or one you search, then its coordinates (device location is rounded to about 1 km)</td>
            <td>From first use, while Weather is on</td>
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

      <h2>This website</h2>
      <p>
        No accounts, forms, analytics or advertising cookies. It is hosted by Vercel, which keeps short-lived request logs including IP
        addresses.
      </p>

      <h3>The online demo</h3>
      <p>
        The demo runs Stilltab in your browser tab. What you change there is stored in that browser only. Its weather and daily photo
        features contact Open-Meteo, BigDataCloud and Wikimedia Commons as described above.
      </p>

      <h2>Donations and email</h2>
      <p>
        Stilltab is free. If a donation link is shown and you use it, the payment happens on that service’s own site under its privacy
        policy. If you email us, we use your message and address only to answer you.
      </p>

      <h2>Your rights</h2>
      <p>
        We hold no account or usage data about you. To ask about or delete email you have sent us, write to <Mail />. If you are in the EU
        or UK you can also complain to your data protection authority. Uninstalling the extension deletes everything it stored in your
        browser.
      </p>

      <h2>Children</h2>
      <p>Stilltab is not aimed at children under 13, and we do not knowingly hold data about them.</p>

      <h2>Changes</h2>
      <p>We will update this page and its date when anything changes.</p>
    </Policy>
  )
}
