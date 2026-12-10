<div align="center">

<img src="docs/brand/icon-256.png" alt="Stilltab icon" width="96" height="96">

# Stilltab

**A calm, customisable new tab for Chrome.**
A clock, search, shortcuts, a focus timer, tasks and a few gentle widgets on a background you choose.
No accounts, no analytics, no server: your data stays in your browser.

[![CI](https://github.com/pranaybathini/StillTab/actions/workflows/ci.yml/badge.svg)](https://github.com/pranaybathini/StillTab/actions/workflows/ci.yml)
[![License: GPL-3.0-only](https://img.shields.io/badge/license-GPL--3.0--only-blue.svg)](LICENSE)

[Website](https://stilltab.pranaybathini.com) · [Try it in the browser](https://stilltab.pranaybathini.com/try) · [Privacy](docs/PRIVACY.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

</div>

![Stilltab home screen](docs/store-assets/1-home.jpg)

<p align="center">
  <img src="docs/store-assets/2-make-it-yours.jpg" width="49%" alt="Customise drawer">
  <img src="docs/store-assets/3-game-room.jpg" width="49%" alt="Game Room">
</p>

## Features

- **Backgrounds:** bundled photos, a few animated scenes, looping videos, solid colours, your own image or video, and an optional daily photo from Wikimedia Commons (off until you turn it on).
- **Home:** digital or analogue clock with font choices, greeting, quote, search (the browser's default provider or a few named engines), and draggable shortcuts.
- **Tools:** tasks, focus timer with optional ambient sound and end-of-session notifications, breathing exercises, notes, daily intention, gratitude line, countdown, world clocks, calculator and more.
- **Weather:** starts from the city named by your time zone; search another place or use your device location.
- **Integrations (optional):** Calendar (Google, Outlook, iCloud or Proton private iCal link) and Todoist.
- **Browser extras (optional permissions):** tab stash, bookmarks and top sites in the command palette.
- **Organise:** profiles, swipeable screens, a drag-and-resize widget canvas, hot corners, custom CSS and a widget builder.
- **Game Room:** 30 offline games with levels, XP, achievements and daily/weekly challenges ([details](docs/GAME-ROOM.md)).
- **Your data:** backup and restore to a file, recovery snapshots, optional settings sync through Chrome's own sync, and "Erase all data".

The full, verified feature list is in [`docs/STORE-LISTING.md`](docs/STORE-LISTING.md).

## Install

Stilltab is not on the Chrome Web Store yet. Until it is, build it yourself (below) and load it unpacked.

## Privacy in short

- No accounts, analytics, advertising, telemetry or crash reporting. There is no Stilltab server to receive anything.
- Tasks, notes, settings and layout are stored in `chrome.storage.local` on your device.
- The extension contacts third-party services only for features you use: Open-Meteo (weather, on by default), BigDataCloud (only if you tap "Use my location"), Wikimedia Commons (optional daily photo), and your calendar provider or Todoist if you connect them.
- Chrome shows one install prompt (location) because Chrome does not allow `geolocation` to be optional. Position is read only when you tap "Use my location". Everything else is requested at the moment you use the feature, one host at a time. There is no permission to read every website.

Details: [`docs/PRIVACY.md`](docs/PRIVACY.md) (what is stored and sent) and [`docs/PERMISSIONS.md`](docs/PERMISSIONS.md) (every permission and why).

## Development

Prerequisites: **Node.js 22 or newer** and npm (bundled with Node). Chrome 120 or newer to run the extension.

```bash
git clone https://github.com/pranaybathini/StillTab.git
cd StillTab
npm install
npm run dev          # builds the extension into apps/extension/.output/chrome-mv3-dev and rebuilds on change
```

Load it in Chrome:

1. Open `chrome://extensions` and switch on **Developer mode**.
2. Click **Load unpacked** and choose `apps/extension/.output/chrome-mv3-dev` (or `chrome-mv3` after `npm run build`).
3. Open a new tab. Chrome allows one new-tab extension at a time, so disable any other.

Common commands (run from the repository root):

| Command | What it does |
|---|---|
| `npm run dev` | Extension dev build with rebuild on change |
| `npm run dev:web` | The same UI as a plain web page at <http://localhost:5199> (quick UI work, no Chrome APIs) |
| `npm run dev -w @stilltab/web` | The website at <http://localhost:3000> |
| `npm run build` | Production extension build in `apps/extension/.output/chrome-mv3` |
| `npm run check` | Prettier check, ESLint (including architecture boundaries), typecheck, unit tests and build. Run before every pull request |
| `npm run test:e2e -w @stilltab/extension` | Builds the extension and runs the Playwright tests against it (needs `npx playwright install chromium` once) |
| `npm run zip -w @stilltab/extension` | Packages the extension for upload |

The website needs no environment variables to run. See [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) for the full guide.

## Repository layout

| Path | What it is |
|---|---|
| [`apps/extension`](apps/extension) | The new-tab app (React 19, Vite, Tailwind 4), packaged as a Chrome Manifest V3 extension with [WXT](https://wxt.dev) |
| [`apps/web`](apps/web) | The website: landing page, blog and feature guides, privacy policy, terms, support, and an online demo at `/try` (Next.js) |
| [`packages/core`](packages/core) | Framework-free domain logic: workspace model and migrations, timer, tasks, layout, games, sync merge. Unit-tested |
| [`packages/ui`](packages/ui) | Design tokens, Tailwind theme and accessible primitives shared by the extension and website |
| [`docs/`](docs/README.md) | Architecture, privacy, permissions, design, release process and project history |

Architecture overview with diagrams: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Contributing

Bug reports, ideas and pull requests are welcome. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first, and the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems privately, as described in [`SECURITY.md`](SECURITY.md).

## Licence

Stilltab's source code is licensed under the **GNU General Public License v3.0 only** ([`LICENSE`](LICENSE)).

Bundled photos, videos, sounds and fonts are **third-party works under their own licences**, not GPL. See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for what is included, where it came from and what you may do with it.

The GPL does not grant any trademark rights in the Stilltab name or icon.
