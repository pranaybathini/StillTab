# Chrome Web Store listing (draft)

Source of truth for the listing copy and the dashboard answers. Every claim below was checked against the code on 2026-12-10. Re-check the permission list against `apps/extension/wxt.config.ts` and the privacy policy ([PRIVACY.md](PRIVACY.md)) on the day you submit. Some workstreams (tab stash, command palette, daily photo, quick links) were still landing when this was written.

## Single purpose

Stilltab replaces the new tab page with one customisable new tab: a clock, search, shortcuts and a few small widgets, on a background you choose.

(Everything in the product is a part of that page. Do not add feeds, mail or other unrelated services.)

## Name and summary

- Name: Stilltab
- Summary (132 characters max): `A calm Chrome new tab. Start with a clock, search and shortcuts; add focus, tasks and widgets when you need them.` (113)

## Short description

A calm, customisable new tab. Start with a clock, search and shortcuts, then add focus, tasks and other small tools when you need them.

## Long description

Stilltab turns your new tab into one quiet, customisable page.

Make it yours
- Backgrounds: bundled photos, a few animated scenes, a solid colour, or your own image or video. An optional daily photo from Wikimedia Commons, off until you turn it on.
- A glass look for search, shortcuts, dock, widgets and settings. Set how see-through it is, or turn it off for thin, flat outlines.
- A digital or analogue clock with your choice of font and options, a greeting and a quote.
- Light and dark looks, accent colours, a tab title and icon of your choice, and your own custom CSS if you like.
- Screens you can swipe between, profiles for work and home, hot corners and an idle screensaver.
- Quiet mode for focus: a clock you can move, with only Search and Settings in the dock. Hide the time if you like, or add a rain sound.

Get around fast
- A search box that uses your browser's own default search provider (or Google, DuckDuckGo, Bing or Ecosia).
- Shortcuts you can add, edit and drag into order. Use the site's icon, a built-in one or your own upload, and pick the tile colour and opacity.
- A command palette. If you allow it, it can suggest your own bookmarks and most-visited sites.

Small tools, close by
- Bookmarks: see them sorted into groups such as Social, Work and Video, or in your own groups and folders, as a list or as icons. Search, star, add, edit, move and delete them.
- Website widgets: keep a page on your new tab, or shrink it to a small site icon.
- Tasks, a focus timer (Pomodoro) with a seven-day chart and optional end-of-session notifications, breathing exercise, notes, a gratitude line, a daily intention, a countdown and world clocks.
- Weather, starting with an approximate city from your time zone; search for another place, or use your location if you allow it.
- Calendar: connect a Google, Outlook, iCloud or Proton calendar with its private iCal link and see the coming week, plus the next event at a glance (optionally in the top bar).
- Todoist: see what's due, tick tasks off and add new ones.
- Tab stash: save the tabs of a window to a list and reopen them later.
- A game room of short, quiet games that work offline. Its button can be hidden.

Free and open source
- Everything is free. There are no in-app purchases. The code is open source under GPL-3.0.

Your data
- Your tasks, notes, settings and layout are stored in your browser on your device. There are no accounts, no ads, no analytics and no Stilltab server.
- Optional sync: turn it on in settings to carry your look and layout between computers through Chrome's own sync. Tasks, notes and photos are never synced.
- Bookmarks are optional. They are read on your device, never sent anywhere, and changed only when you change them.
- Weather is on when you install and asks Open-Meteo for the forecast of the city named by your time zone; you can turn it off. Other outside services are contacted only when you use them: BigDataCloud (if you use your location; if your device cannot find it, it estimates a city from your IP address), the optional daily photo (Wikimedia Commons), websites you add as widgets, and, if you connect them, Todoist and your calendar provider. Those services see your IP address like any website would.
- Chrome shows one prompt at install, to detect your location; Stilltab reads it only when you tap "Use my location" in Weather. Other extra permissions are asked only at the moment you use a feature, and there is no permission to read every website. You can back up and restore your settings to a file.

Stilltab does not change your browser's search settings or homepage. It replaces the new tab page only, and does not apply in Incognito windows.

## Feature bullets (all true today)

| Claim | Where verified |
|---|---|
| Bundled photos, animated scenes, solid colour, own image/video | `data/backgrounds.ts`, `home/liveScenes.ts`, `studio/tabs/BackgroundTab.tsx`, `SolidColorPicker.tsx` |
| Optional daily photo (Wikimedia Commons), off until enabled | `studio/tabs/DailyPhotoSection.tsx`, `shared/platform/dailyPhoto.ts` |
| Digital/analogue clock, fonts, quote | `home/Clock.tsx`, `AnalogClock.tsx`, `Quote.tsx` |
| Search via the browser's default provider, else four engines | `shared/platform/search.ts`, `home/Search.tsx` (`ENGINES`) |
| Shortcuts with Chrome-cache icons | `home/Shortcuts.tsx`, `shared/platform/favicon.ts` |
| Screens, profiles, hot corners, idle screensaver | `features/screens`, `features/profiles`, `shell/useHotCorners.tsx`, `shell/Screensaver.tsx` |
| Custom CSS, tab title and icon | `advanced/` |
| Tasks, focus timer, breathe, notes, intention, gratitude, countdown, world clocks, weather, calendar, Todoist, tab stash | `widgets/registry.tsx` |
| Command palette | `features/palette` |
| Backup export and import | `core/backup.ts`, `studio/ImportBackup.tsx` |
| Notifications for focus end (optional permission) | `background.ts`, `shared/platform/notifications.ts` |

Not claimed: "nothing leaves your device", "works offline everywhere" (weather, calendar, Todoist and the daily photo need a connection), "free forever", sync of tasks, notes or photos (only look and layout sync, through Chrome, and only if turned on), Edge or Firefox support.

## Permission justifications (paste into the dashboard)

Required at install:

- `storage`: save the user's tasks, notes, settings, layout and connection secrets on their device.
- `favicon`: show site icons for shortcuts from Chrome's own cache, so no third-party icon service is used.
- `search`: run the new-tab search box through the user's default search provider.
- `alarms`: end focus timers and notify while no new tab is open.
- `geolocation`: read approximate position only when the user taps "Use my location" in Weather (rounded to about 1 km), and refresh a place set that way when a new tab opens. Chrome does not allow this permission to be optional, so the install prompt says "Detect your physical location".

Optional, requested only when the user uses the feature:

- `notifications`: tell the user when a focus session or break ends.
- `tabs`: read titles and URLs of the current window's tabs only when the user taps "Stash this window". Stored on the device.
- `bookmarks`, `topSites`: suggest the user's own bookmarks and most-visited sites in the command palette and shortcut picker, and let the optional Bookmarks widget search, browse and organise bookmarks (add, edit, move, delete, on the user's action), after the user taps "Allow". Never sent; only the addresses marked as favourites or moved to a group are saved with the settings.
- Host permissions, one origin at a time, from a click, removed on disconnect (no wildcard over the web):
  - `https://api.todoist.com/*`: the Todoist widget, using the user's own API token.
  - `https://calendar.google.com/*`, `https://outlook.office365.com/*`, `https://outlook.live.com/*`, `https://*.icloud.com/*`, `https://calendar.proton.me/*`: download the one iCal file the user pastes from that provider, to show their events.

Host permission justification (short form): "To read a calendar the user chooses to connect, Stilltab must download its iCal file from the calendar provider. Chrome only allows that with a host permission, so the manifest lists the five named providers as optional and the extension requests only the single host the user's link is on, after they click Connect."

Remote code: none. All scripts, fonts and photos ship in the package. The page's content security policy blocks remote scripts, images and fonts. Data fetched from the network is plain data (weather numbers, calendar text, task lists, photo files).

## Data usage disclosure (dashboard answers)

Confirm these with whoever owns legal review. They are deliberately conservative.

| Data type | Collect? | Basis |
|---|---|---|
| Personally identifiable information | No | No accounts; nothing sent to us. |
| Health information | No | |
| Financial and payment information | No | |
| Authentication information | Yes (declare) | The Todoist token and calendar secret link are stored on the device and sent only to Todoist or the calendar provider the user connected, to fetch their own data. Not sent to us. |
| Personal communications | No | |
| Location | Yes (declare) | Approximate position, rounded to about 1 km, sent to Open-Meteo and BigDataCloud only after the user taps "Use my location" (and refreshed silently on new tabs for a place set that way). A typed city name, or by default the city named by the browser's time zone, goes to Open-Meteo. |
| Web history | No | Top sites, bookmarks and tab URLs are read on the device after opt-in and never transmitted. If reviewers treat the tab stash as web history, declare it as "stored locally, not transmitted". |
| User activity | No | No analytics or telemetry. |
| Website content | No | |

Use certifications (all three): data is not sold to third parties; not used or transferred for purposes unrelated to the single purpose; not used for creditworthiness or lending.

Privacy policy URL: https://stilltab.pranaybathini.com/privacy (it must list Open-Meteo, BigDataCloud, Wikimedia Commons, Todoist and the calendar providers).

## Screenshot shot-list

Size 1280x800, 24-bit PNG or JPEG, no alpha, 1 to 5 images (use 5). Clean profile, no personal shortcuts or real calendar data; use made-up events. Use the same photo across shots so they read as one product. Add a 440x280 small promo tile and, optionally, a 1400x560 marquee tile.

1. Home: clock, greeting, quote, search and a row of neutral shortcuts on a calm photo. Caption: "Start with the essentials".
2. A focus setup with Tasks, Focus timer, weekly session bars and shortcuts visible together. Caption: "Add focus when you need it".
3. Shortcuts grouped into folders, with the bookmark import picker visible. Caption: "Your sites, your way".
4. Customise drawer open on Background (photo grid and the animated scenes). Caption: "Make it yours".
4. Calendar widget open with a sample week, the next-event line at top, and the weather sheet in the top bar. Caption: "Your day at a glance".
5. The guided Calendar setup (Google tab) showing the steps, or the command palette. Caption: "Connect only what you choose".

## Pre-submission checklist

- [ ] Chrome Web Store developer account registered (one-time fee), email verified, 2-step verification on, publisher name set (and trader status if selling in the EU).
- [ ] Support email (shown on the listing) set up and monitored. Fill the Contact placeholder in PRIVACY.md with the same address.
- [ ] Privacy policy published at a public HTTPS URL **and the 9 Dec 2026 text deployed** (the live page still had the old "no permission to read your open tabs" wording and no install-time location prompt when checked); date, contact and publisher placeholders filled; text matches the shipped build.
- [ ] Manifest checked in the built zip: name, description, icons 16/32/48/128, permissions equal the lists above, no broad host pattern. Run the `manifest.test.ts` check and `npm run check` on the release commit.
- [ ] Version number set in `package.json` / manifest for this release.
- [ ] Assets: icon 128x128, five 1280x800 screenshots, 440x280 small tile, optional marquee, optional promo video link.
- [ ] Listing text pasted from this file; category (Productivity); language.
- [ ] Single-purpose statement, every permission justification and the host-permission justification filled in; remote code: No.
- [ ] Data usage form completed and consistent with the privacy policy.
- [ ] Real-Chrome pass of the permission prompts: notifications, geolocation, tabs, bookmarks and top sites, calendar and Todoist connect (grant, deny then Try again, disconnect), and the daily photo.
- [ ] Test the unpacked build in a fresh Chrome profile, including Incognito (the new tab is not overridden there) and a first-run with no data.
- [ ] Distribution: visibility (public or unlisted), regions, and no pricing claims in the text.
