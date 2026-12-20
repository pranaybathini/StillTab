# Stilltab Privacy Policy

Last updated: 10 December 2026
Contact: pranaybathini.dev@gmail.com
Publisher: Pranay Bathini

The published policy is https://stilltab.pranaybathini.com/privacy (`apps/web/src/app/privacy/page.tsx`). This file is the detailed reference behind it, derived from the extension source code. Re-verify against the shipped build before publishing. The deployed page must match `apps/web/src/app/privacy/page.tsx` (10 December 2026 text; deploy it before submitting).

## Summary

- Stilltab has no accounts and no analytics, telemetry or error reporting. We receive none of your data.
- Everything you create (tasks, notes, settings, layout, shortcuts, focus history) is stored on your device only.
- Weather is on when you install: it sends the city named by your browser's time zone to Open-Meteo and shows its forecast. Turn the Weather widget off to stop it. Otherwise the extension contacts third-party services only for features you use: weather (Open-Meteo, and BigDataCloud if you use device location), the optional daily photo (Wikimedia Commons), and, only if you connect them, your calendar provider (Google, Outlook, iCloud or Proton) and Todoist.
- It can reach only a short, named list of sites that need your permission (see "Permissions"). It has no permission to read every website.
- Backgrounds, fonts and icons ship inside the extension. The new tab page loads no remote images, fonts or scripts.

## What is stored on your device

All of this stays in your browser profile, in `chrome.storage.local` (the web build falls back to `localStorage`), plus one IndexedDB store.

| Data | Where (key) | Notes |
|---|---|---|
| Workspace: settings, layout, widgets, tasks, notes, shortcuts, focus history, notification preferences, custom CSS, saved weather place | `stilltab:workspace` | Not synced; stays on this device. |
| Snapshots of the workspace (for recovery) | `stilltab:snapshots` | Local only. |
| Profiles and per-profile workspaces | `stilltab:profiles`, `stilltab:profile:<id>` | Local only. |
| Custom background image | `stilltab:custom-background` | Your own file, stored as a data URL. |
| Custom background video | IndexedDB (media store, `mediaStore.ts`) | Your own file; never uploaded. |
| Calendar feed address (secret iCal URL) | `stilltab:secret:calendar-feed` | Kept separate from the workspace; excluded from backups, snapshots and exports. |
| Todoist API token | `stilltab:secret:todoist-token` | Same as above. Stored unencrypted in extension storage on this device. |
| Cached calendar/Todoist responses | `stilltab:cache:<name>` (e.g. `calendar-feed`) | Disposable, size and age limited, never exported. |
| Stashed tab groups (titles and URLs of tabs you chose to stash) | `stilltab:stash` | Local only. Needs the optional `tabs` permission, asked when you first stash a window. |
| Command palette data (your own custom search shortcuts) | `stilltab:palette` | Local only; outside the workspace and backups. |
| Daily photo: cached photos and credits | IndexedDB `stilltab-daily-photo`, `stilltab:cache:daily-photo-state` | Only if you turn on the daily photo. Removable in Settings. |
| Top-bar "next event" preference | `localStorage` `stilltab:pref:calendar-topbar` | A yes/no flag. |
| Last quote shown | `localStorage` (Quote.tsx) | A number only. |

Sync is off by default. If you turn it on in Customise > More, a subset of the active profile's settings is written to `chrome.storage.sync` (keys starting `st1.`), which Chrome syncs through your own browser account. Synced: look and feel, controls, shortcuts, widget enablement and layout, the Countdown label and date, and custom CSS. Never synced: tasks, notes, intention and gratitude, focus timer and history, weather place and cache, calendar and Todoist data and secrets, tab stashes, custom photos and videos, and other profiles. Stilltab has no server and receives none of it. "Stop syncing and delete synced copy" removes it. Sync only works while you are signed in to Chrome with sync turned on.

## Network requests

| Service | What is sent | When | Optional? |
|---|---|---|---|
| Open-Meteo geocoding (`geocoding-api.open-meteo.com`) | The city named by your browser's time zone (first use) or the text you type in Weather search, plus your IP address (inherent to any request) | On first use while Weather is on, and as you search for a city | On by default; turn the Weather widget off |
| Open-Meteo forecast (`api.open-meteo.com`) | Latitude and longitude of your chosen place (device fixes are rounded to 2 decimals, about 1 km), temperature unit, timezone=auto, plus your IP | While Weather is on: when it loads and periodically refreshes (stale after 30 min) | On by default; turn the Weather widget off |
| BigDataCloud reverse geocoding (`api-bdc.io`, `/data/reverse-geocode-client`) | Coordinates rounded to about 1 km (`roundCoord`), language `en`, plus your IP. No cookies, no referrer. | Only for a place set from "Use my location", when set and when you have moved about 2 km | Yes: only if you tap "Use my location". Falls back to "Near you" on failure. If the device cannot give a position, the same endpoint is called with no coordinates and answers from your IP address (approximate, city-level); that call happens only on your tap. |
| Your calendar provider: `calendar.google.com`, `outlook.office365.com` or `outlook.live.com`, `*.icloud.com`, `calendar.proton.me` (the one that hosts the iCal link you paste) | A GET to the exact link you pasted (it contains your secret token). No cookies. Stilltab shows you the host and the next events before it saves anything. | When you press "Check calendar", then when the Calendar widget or the optional top-bar line loads and refreshes (cache about 15 min) | Yes: only if you connect a calendar; the browser asks permission for that one host |
| Wikimedia Commons (`commons.wikimedia.org`, images from `upload.wikimedia.org` and `thumb.wikimedia.org`) | Anonymous GETs for a featured photo and its credit. No cookies, no referrer. Your IP address and browser User-Agent, as with any request. | Roughly once a day, only while the daily photo is your chosen background | Yes: off until you turn on the daily photo |
| Todoist (`https://api.todoist.com/api/v1`) | Your API token (as authorization) and requests to list and update your tasks. No cookies. | While the Todoist widget is open, refreshed about every 5 min | Yes: only if you connect Todoist; the browser asks permission for that origin |
| Your default search provider | The text you search, handed to the browser's own search (`chrome.search.query`). Stilltab never sees results. | When you submit a search | Core feature of the search box; the provider is whatever your browser uses |
| Websites you open from shortcuts or the dock | Normal browser navigation to the link you click | When you click | You control the links |

Site icons for shortcuts come from Chrome's local favicon cache (the extension `_favicon` API). Stilltab does not fetch them from a third-party icon service. If Chrome has no icon, a generic one is shown.

Unsplash: photos are bundled in the extension and credited with a link to unsplash.com. The extension itself makes no request to Unsplash; the credit is an ordinary link that only loads if you click it.

Geolocation: the permission is granted at install; the position is read only after you tap "Use my location", and once more, silently, each time a new tab opens while the place was set from the device (so the forecast follows you). It is never read otherwise. Coordinates are rounded to 2 decimals before being stored or sent. Each tap asks the browser for a fresh position, not a cached one.

Third-party services receive your IP address as part of any web request and have their own policies: Open-Meteo, BigDataCloud, Wikimedia, Todoist, and your calendar provider.

## Permissions and what they allow

Stilltab asks for the minimum at install and asks for the rest only when you use the feature, from a click. The exact list is in the Web Store section below. In short:

- Installed with: storage, favicon, search, alarms, and geolocation. Chrome shows one install prompt, "Detect your physical location", because Chrome does not allow geolocation to be requested later. Stilltab reads the position only when you tap "Use my location" in Weather.
- Asked later, one by one: notifications, tabs (stash a window), bookmarks and top sites (your own links in the palette, the shortcut picker and the Bookmarks widget; read on demand and never sent. The widget changes a bookmark only when you do, and keeps the addresses you mark as favourites or move to a group with your settings), and access to a named host for Calendar or Todoist.
- There is no permission to read or change every website. Calendar and Todoist can only be connected to the named hosts above, and you can take the access back at any time by disconnecting.
- Calendar links from any other host (for example a company's own server) are not supported, because the extension has no permission that would allow them.

## What we do not do

- There is no sign-in.
- No analytics, advertising, tracking, telemetry or crash reporting (a search of the source found none, and no such dependency in the package manifests).
- We do not read your browsing history or page content. Open tabs are read only when you tap "Stash this window" (optional `tabs` permission), and the list stays on your device.
- We never sell your data or share it for advertising. We do not receive it in the first place.
- Custom CSS is blocked from loading remote images or fonts by the extension's content security policy.

## Deleting your data

- Remove integrations: disconnecting Calendar or Todoist removes the stored secret and cached copy and revokes the host permission.
- "Erase all data on this device" (Customise, bin button): clears the workspace, snapshots, custom background and video, profiles, and every key beginning `stilltab:` (including secrets and caches). It asks you to type a word first. The same wipe is offered on the error screen as "Reset saved data", after a confirmation that says it also removes earlier versions.
- Uninstalling the extension removes all its local data from the browser.
- Because we hold no data, there is nothing to delete on our servers. Data held by Open-Meteo, BigDataCloud, Todoist or your calendar provider is governed by them.

## How data is kept

- Chrome stores data on the device without extra encryption from us. Anyone who can use the Chrome profile can read it.
- Calendar links and Todoist tokens are kept apart from the workspace. Export files and backups leave them out and are plain files the user keeps.
- Third-party services (Open-Meteo, BigDataCloud, Wikimedia Commons, Todoist, calendar providers) receive requests with the user's IP address and handle them under their own policies; we do not control that.
- The website is hosted by Vercel, which keeps short-lived request logs including IP addresses and may process them outside the user's country.

## Email and your rights

- Email sent to us is used only to answer it. We keep it as long as needed to answer, delete it on request, and reply to privacy requests within 30 days.
- Users in the EU or UK may also complain to their data protection authority.

## Saving and recovery

- If this device's storage is full, Stilltab first drops its oldest recovery snapshots to make room. If the change still cannot be saved, a warning stays on screen with "Try again"; nothing is discarded silently.
- If the saved data cannot be read, Stilltab says so at once and offers to restore an earlier version, to download the data as it is, or (after a confirmation) to reset. Nothing is changed until you choose.
- With several new tabs open, a save made in one tab is merged with changes saved by another instead of overwriting them.

## Children

Stilltab is not directed at children under 13 and collects no personal information from anyone, since it has no accounts and receives no data.

## Changes

We will update this page and its date when behaviour changes. A change that affects what leaves the device is described in the extension release notes and the store listing before it takes effect.

---

## Chrome Web Store permission justifications

Required permissions (`wxt.config.ts`):

- `storage`: save tasks, notes, settings, layout and secrets on the device.
- `favicon`: show site icons for shortcuts from Chrome's own cache.
- `search`: run searches through the user's default search provider.
- `alarms`: end focus timers while the tab is closed.
- `geolocation`: read approximate position only when the user taps "Use my location" in Weather (rounded to about 1 km), and to follow a place set that way when a new tab opens. Chrome does not allow this permission to be optional.

Optional permissions (requested only at point of use):

- `notifications`: tell the user when a focus session or break ends (asked when a timer is first started or tested).
- `tabs`: read the titles and URLs of the tabs in the current window, only when the user taps "Stash this window". Stored on the device only.
- `bookmarks` and `topSites`: show the user's own bookmarks and most-visited sites as suggestions in the command palette and shortcut picker, only after the user taps "Allow". Read on demand; never stored or sent anywhere.
- Optional host permissions (each requested for exactly one origin, from a click, and removed on disconnect; there is no wildcard over the web):
  - `https://api.todoist.com/*`: the Todoist widget, with the user's own API token.
  - `https://calendar.google.com/*`, `https://outlook.office365.com/*`, `https://outlook.live.com/*`, `https://*.icloud.com/*`, `https://calendar.proton.me/*`: download the one iCal file the user pastes from that provider, so the Calendar widget can show their events. Only the host the user's link is on is requested.

No host permission is needed for weather (Open-Meteo, BigDataCloud) or the daily photo (Wikimedia Commons): those hosts allow anonymous cross-origin requests.

Content security policy: `script-src 'self'; object-src 'self'; img-src 'self' data: blob: chrome-extension:; media-src 'self' blob:; font-src 'self'`. No remote code, no remote images or fonts.

Single purpose: one customisable new tab page (see STORE-LISTING.md).
