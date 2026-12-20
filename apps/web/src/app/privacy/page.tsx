import type { Metadata } from 'next'
import { Mail, Policy } from '@/components/Policy'
import { site } from '@/lib/site'

export const metadata: Metadata = { title: 'Privacy', description: 'What Stilltab stores, where, and who else is involved.' }

export default function Privacy() {
  return (
    <Policy
      title="Privacy"
      intro="The short version: there are no accounts, the extension keeps your data in your browser and has no analytics, and this website only counts visits with Google Analytics."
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
            <td>
              Rounded coordinates, to name the place. If your device cannot give a position, a request with no coordinates, which it answers
              from your IP address
            </td>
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
      <p>
        Like any web request, these reach the service with your IP address. We do not control how those services handle it. Each has its own
        privacy policy, so read it before you use the feature.
      </p>
      <h3>What the extension does not do</h3>
      <ul>
        <li>No analytics, advertising, tracking or crash reporting.</li>
        <li>
          No permission to read or change the websites you visit or your history. Your open tabs, bookmarks and most-visited sites are never
          read in the background; see the permissions below.
        </li>
        <li>No remote code. Photos, fonts and sounds ship inside the extension.</li>
        <li>We never sell your data or share it for advertising. We do not hold it, so there is nothing to sell.</li>
      </ul>
      <h3>How it is kept</h3>
      <p>
        Chrome stores your data on this device without extra encryption from us, and keeps calendar links and Todoist tokens apart from your
        workspace. Anyone who can use your Chrome profile can read them, so protect your device and sign out of shared computers. Export
        files and backups are plain files that you keep; they leave out calendar links and tokens.
      </p>

      <h3>Permissions</h3>
      <p>
        At install, Chrome shows one prompt: <strong>detect your physical location</strong> (<code>geolocation</code>). Stilltab reads it
        when you tap “Use my location” in Weather, and then again when a new tab opens, so a place you set that way stays current. It rounds
        it to about 1 km and never stores a precise position. The other install permissions are <code>storage</code>, <code>alarms</code>,{' '}
        <code>search</code> and <code>favicon</code>. These do not read your pages.
      </p>
      <p>These are optional. Chrome asks for each from a click, and you can turn it off again:</p>
      <ul>
        <li>
          <strong>Tabs</strong>: the titles and addresses of the tabs in your current window, read only when you tap “Stash this window”.
          The stash is kept on your device.
        </li>
        <li>
          <strong>Bookmarks</strong> and <strong>most-visited sites</strong>: shown as suggestions in the command palette and shortcut
          picker, and bookmarks in the Bookmarks widget, which adds, edits, moves or deletes one only when you do. Never sent anywhere. The
          addresses you mark as favourites or move to a group are saved with your settings.
        </li>
        <li>
          <strong>Notifications</strong>: to tell you when a timer ends. <strong>Named sites</strong> (Todoist and calendar providers): only
          the ones you connect.
        </li>
      </ul>

      <h2>This website</h2>
      <p>
        No accounts, forms or advertising. This website uses Google Analytics to count visits and see which pages people read, and Google
        Analytics sets cookies for that. It is never used inside the extension and it never sees anything you store in Stilltab. The site is
        hosted by Vercel, which keeps short-lived request logs including IP addresses. Google and Vercel may process data in countries other
        than yours.
      </p>

      <h3>The online demo</h3>
      <p>
        The demo runs Stilltab in your browser tab. What you change there is stored in that browser only. Its weather and daily photo
        features contact Open-Meteo, BigDataCloud and Wikimedia Commons as described above.
      </p>

      <h2>Donations and email</h2>
      <p>
        Stilltab is free. The Support page, and the Support button in the extension’s settings, link to GitHub Sponsors, Ko-fi, Buy Me a
        Coffee and UPI. Nothing is sent when you open that page beyond a normal page load; if you pay, the payment happens on that service
        under its own privacy policy and we do not see it. If you email us, we use your message and address only to answer you.
      </p>

      <h2>Your rights</h2>
      <p>
        We hold no account or usage data about you. To ask about or delete email you have sent us, write to <Mail />. We keep an email only
        as long as needed to answer it, delete it when you ask, and reply to privacy requests within 30 days. If you are in the EU or UK you
        can also complain to your data protection authority.
      </p>
      <p>
        Everything else is in your browser, under your control: “Erase all data” in Settings clears it, and uninstalling the extension
        deletes everything it stored.
      </p>

      <h2>Children</h2>
      <p>Stilltab is not aimed at children under 13, and we do not knowingly hold data about them.</p>

      <h2>Changes</h2>
      <p>
        We will update this page and its date when anything changes. If a change affects what leaves your device, such as a new service, we
        will describe it in the extension’s release notes and the store listing before it takes effect.
      </p>
    </Policy>
  )
}
