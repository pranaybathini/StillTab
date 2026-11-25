# Stilltab Privacy Policy (DRAFT)

Last updated: [DATE]
Contact: [CONTACT EMAIL / SUPPORT URL]
Publisher: [LEGAL NAME / DEVELOPER ACCOUNT]

This draft is derived from the extension source code. Re-verify against the shipped build before publishing, and have it legally reviewed.

## Summary

- Stilltab needs no account and has no analytics, telemetry or error reporting. Without an account we receive none of your data.
- Optional, for Pro only: an account on the Stilltab website (email via Supabase, payments via Paddle as merchant of record, hosting on Vercel). A linked browser checks its plan about once a day with a device token. Your workspace is never sent. The website's privacy page (`apps/web/src/app/privacy/page.tsx`) covers this in full and should be the published policy.
- Everything you create (tasks, notes, settings, layout, shortcuts, focus history) is stored on your device only.
- The extension contacts third-party services only for features you use: weather (Open-Meteo, and BigDataCloud if you use device location), the optional daily photo (Wikimedia Commons), and, only if you connect them, your calendar provider (Google, Outlook, iCloud or Proton) and Todoist.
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
| Open-Meteo geocoding (`geocoding-api.open-meteo.com`) | The city text you type in Weather search, plus your IP address (inherent to any request) | As you search for a city | Yes: only if you use the Weather widget and search |
| Open-Meteo forecast (`api.open-meteo.com`) | Latitude and longitude of your chosen place (device fixes are rounded to 2 decimals, about 1 km), temperature unit, timezone=auto, plus your IP | When the Weather widget loads and periodically refreshes (stale after 30 min) | Yes: only if Weather is used |
| BigDataCloud reverse geocoding (`api-bdc.io`, `/data/reverse-geocode-client`) | Coordinates rounded to about 1 km (`roundCoord`), language `en`, plus your IP. No cookies, no referrer. | Only for a place set from "Use my location", when set and when you have moved about 2 km | Yes: only if you tap "Use my location". Falls back to "Near you" on failure. |
| Your calendar provider: `calendar.google.com`, `outlook.office365.com` or `outlook.live.com`, `*.icloud.com`, `calendar.proton.me` (the one that hosts the iCal link you paste) | A GET to the exact link you pasted (it contains your secret token). No cookies. Stilltab shows you the host and the next events before it saves anything. | When you press "Check calendar", then when the Calendar widget or the optional top-bar line loads and refreshes (cache about 15 min) | Yes: only if you connect a calendar; the browser asks permission for that one host |
| Wikimedia Commons (`commons.wikimedia.org`, images from `upload.wikimedia.org` and `thumb.wikimedia.org`) | Anonymous GETs for a featured photo and its credit. No cookies, no referrer. Your IP address and browser User-Agent, as with any request. | Roughly once a day, only while the daily photo is your chosen background | Yes: off until you turn on the daily photo |
| Todoist (`https://api.todoist.com/api/v1`) | Your API token (as authorization) and requests to list and update your tasks. No cookies. | While the Todoist widget is open, refreshed about every 5 min | Yes: only if you connect Todoist; the browser asks permission for that origin |
| Your default search provider | The text you search, handed to the browser's own search (`chrome.search.query`). Stilltab never sees results. | When you submit a search | Core feature of the search box; the provider is whatever your browser uses |
| Websites you open from shortcuts or the dock | Normal browser navigation to the link you click | When you click | You control the links |

Site icons for shortcuts come from Chrome's local favicon cache (the extension `_favicon` API). Stilltab does not fetch them from a third-party icon service. If Chrome has no icon, a generic one is shown.

Unsplash: photos are bundled in the extension and credited with a link to unsplash.com. The extension itself makes no request to Unsplash; the credit is an ordinary link that only loads if you click it.

Geolocation: the position is read only after you tap "Use my location" and grant the browser's location permission. Coordinates are rounded to 2 decimals before being stored or sent. After that, a silent refresh reads location again only while the permission remains granted and the place was set from the device.

Third-party services receive your IP address as part of any web request and have their own policies: Open-Meteo, BigDataCloud, Wikimedia, Todoist, and your calendar provider.

## Permissions and what they allow

Stilltab asks for the minimum at install and asks for the rest only when you use the feature, from a click. The exact list is in the Web Store section below. In short:

- Installed with: storage, favicon, search, alarms.
- Asked later, one by one: notifications, geolocation, tabs (stash a window), bookmarks and top sites (your own links in the palette and shortcut picker; read on demand, never stored or sent), and access to a named host for Calendar or Todoist.
- There is no permission to read or change every website. Calendar and Todoist can only be connected to the named hosts above, and you can take the access back at any time by disconnecting.
- Calendar links from any other host (for example a company's own server) are not supported, because the extension has no permission that would allow them.

## What we do not do

- No sign-in is needed to use the extension (accounts exist only for Pro).
- No analytics, advertising, tracking, telemetry or crash reporting (a search of the source found none, and no such dependency in the package manifests).
- We do not read your browsing history, open tabs or page content.
- We do not sell or share data. We do not receive it in the first place.
- Custom CSS is blocked from loading remote images or fonts by the extension's content security policy.

## Deleting your data

- Remove integrations: disconnecting Calendar or Todoist removes the stored secret and cached copy and revokes the host permission.
- "Reset saved data": clears the workspace, snapshots, custom background and video, profiles, and every key beginning `stilltab:` (including secrets and caches). Currently this button appears on the error/crash screen (`AppBoundary.tsx`), not in Settings.
- Uninstalling the extension removes all its local data from the browser.
- Because we hold no data, there is nothing to delete on our servers. Data held by Open-Meteo, BigDataCloud, Todoist or your calendar provider is governed by them.

## Children

Stilltab is not directed at children under 13 and collects no personal information from anyone, since it has no accounts and receives no data.

## Changes

We will update this page and its date when behaviour changes.

---

## Chrome Web Store permission justifications

Required permissions (`wxt.config.ts`):

- `storage`: save tasks, notes, settings, layout and secrets on the device.
- `favicon`: show site icons for shortcuts from Chrome's own cache.
- `search`: run searches through the user's default search provider.
- `alarms`: end focus timers while the tab is closed.

Optional permissions (requested only at point of use):

- `notifications`: tell the user when a focus session or break ends (asked when a timer is first started or tested).
- `geolocation`: read approximate position only when the user taps "Use my location" in Weather.
- `tabs`: read the titles and URLs of the tabs in the current window, only when the user taps "Stash this window". Stored on the device only.
- `bookmarks` and `topSites`: show the user's own bookmarks and most-visited sites as suggestions in the command palette and shortcut picker, only after the user taps "Allow". Read on demand; never stored or sent anywhere.
- Optional host permissions (each requested for exactly one origin, from a click, and removed on disconnect; there is no wildcard over the web):
  - `https://api.todoist.com/*`: the Todoist widget, with the user's own API token.
  - `https://calendar.google.com/*`, `https://outlook.office365.com/*`, `https://outlook.live.com/*`, `https://*.icloud.com/*`, `https://calendar.proton.me/*`: download the one iCal file the user pastes from that provider, so the Calendar widget can show their events. Only the host the user's link is on is requested.

No host permission is needed for weather (Open-Meteo, BigDataCloud) or the daily photo (Wikimedia Commons): those hosts allow anonymous cross-origin requests.

Content security policy: `script-src 'self'; object-src 'self'; img-src 'self' data: blob: chrome-extension:; media-src 'self' blob:; font-src 'self'`. No remote code, no remote images or fonts.

Single purpose: one customisable new tab page (see STORE-LISTING.md).

## Notes for the publisher (delete before publishing)

- Remote code: none. Data use disclosures are drafted in STORE-LISTING.md.
- Re-verify the permission list against `apps/extension/wxt.config.ts` at submission time. Other workstreams (tab stash, palette, daily photo, quick links) were still landing when this was written; `tabs`, `bookmarks` and `topSites` were taken from the manifest as it stood on 2026-11-24.
- "Reset saved data" is still only on the crash screen (see Deleting your data); update this page if it moves to Settings.
