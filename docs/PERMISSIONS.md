# Chrome permissions

Source of truth: `apps/extension/wxt.config.ts` (the manifest). This page explains each entry. The Web Store wording is in
[STORE-LISTING.md](STORE-LISTING.md); what is stored and sent is in [PRIVACY.md](PRIVACY.md). Update all three together.

The extension is Manifest V3, declares no content scripts, and has no `<all_urls>` or wildcard host permission. Its pages run under
`script-src 'self'; object-src 'self'; img-src 'self' data: blob: chrome-extension:; media-src 'self' blob:; font-src 'self'`, so
no remote script, image, media or font can load. Minimum Chrome version: 120.

## Required (granted at install)

| Permission | Why | Code |
|---|---|---|
| `storage` | Keep tasks, notes, settings, layout and secrets on the device. | `shared/platform/storage.ts` |
| `favicon` | Show shortcut icons from Chrome's local cache, not a third-party service. | `shared/platform/favicon.ts` |
| `search` | Run searches through the user's default search provider. | `shared/platform/search.ts` |
| `alarms` | End a focus session while no tab is open. | `entrypoints/background.ts`, `shared/platform/alarms.ts` |
| `geolocation` | Read the position only when the user taps "Use my location" in Weather, and refresh a place set that way on new tabs. Chrome does not allow this permission to be optional, so the install prompt shows "Detect your physical location". | `shared/platform/geolocation.ts` |

## Optional (asked from a click, at the moment of use)

| Permission | Why | Code |
|---|---|---|
| `notifications` | Tell the user when a focus session or break ends. Asked the first time a timer starts. | `entrypoints/background.ts` |
| `tabs` | Read titles and URLs of the current window's tabs when the user taps "Stash this window". Stored on the device only. | `shared/platform/tabs.ts` |
| `bookmarks`, `topSites` | Suggest the user's own bookmarks and most-visited sites in the command palette and shortcut picker. The Bookmarks widget also adds, edits, moves and deletes bookmarks when the user asks, and saves favourite and grouped addresses with the settings. Never sent. | `shared/platform/browserLinks.ts` |

## Optional host permissions

Requested one origin at a time when the user connects an integration, and released on disconnect. Only these patterns can ever be granted:

| Host | Used for |
|---|---|
| `https://api.todoist.com/*` | Todoist widget (the user's own API token) |
| `https://calendar.google.com/*`, `https://outlook.office365.com/*`, `https://outlook.live.com/*`, `https://*.icloud.com/*`, `https://calendar.proton.me/*` | Downloading the one iCal link the user pastes |

The list must match `FEED_HOSTS` in `packages/core/src/feedUrl.ts`; a unit test checks it.

## No permission needed

Weather (Open-Meteo, BigDataCloud) and the daily photo (Wikimedia Commons) use anonymous cross-origin requests to hosts that allow
them, so they need no host permission. Their requests are listed in [PRIVACY.md](PRIVACY.md).

## Changing permissions

Adding a permission or host is a user-visible, review-sensitive change: it can disable the extension for existing users until they
accept it. Before merging one, update this page, `PRIVACY.md`, `STORE-LISTING.md` and the website's privacy page
(`apps/web/src/app/privacy/page.tsx`), and prefer an optional permission requested from a click.
