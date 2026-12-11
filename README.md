<div align="center">

<img src="docs/brand/icon-256.png" alt="Stilltab icon" width="112" height="112">

# Stilltab

### A calm, customisable new tab for Chrome

A clock, search, shortcuts, a focus timer, tasks and a few gentle widgets, on a background you choose.<br>
**No accounts. No analytics. No server.** Your data stays in your browser.

[![CI](https://github.com/pranaybathini/StillTab/actions/workflows/ci.yml/badge.svg)](https://github.com/pranaybathini/StillTab/actions/workflows/ci.yml)
[![License: GPL-3.0-only](https://img.shields.io/badge/license-GPL--3.0--only-blue.svg)](LICENSE)
[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/oenifghkonhcpicdcpcpfnkmihjfeajd?label=Chrome%20Web%20Store&logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/stilltab/oenifghkonhcpicdcpcpfnkmihjfeajd)
[![Chrome Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)](docs/PERMISSIONS.md)
[![Privacy: no tracking](https://img.shields.io/badge/privacy-no%20tracking-2ea44f)](docs/PRIVACY.md)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![Node >= 22](https://img.shields.io/badge/node-%E2%89%A522-339933?logo=nodedotjs&logoColor=white)](docs/DEVELOPMENT.md)

[**Add to Chrome**](https://chromewebstore.google.com/detail/stilltab/oenifghkonhcpicdcpcpfnkmihjfeajd) ·
[**Website**](https://stilltab.pranaybathini.com) ·
[**Try it in your browser**](https://stilltab.pranaybathini.com/try) ·
[Privacy](docs/PRIVACY.md) ·
[Architecture](docs/ARCHITECTURE.md) ·
[Contributing](CONTRIBUTING.md) ·
[Changelog](CHANGELOG.md)

[![Sponsor on GitHub](https://img.shields.io/badge/Sponsor-GitHub-ea4aaa?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/pranaybathini)
[![Support on Ko-fi](https://img.shields.io/badge/Support-Ko--fi-FF5E5B?logo=kofi&logoColor=white)](https://ko-fi.com/pranaybathini)
[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/pranaybathini)

</div>

![Stilltab home screen](docs/store-assets/1-home.jpg)

<p align="center">
  <img src="docs/store-assets/2-make-it-yours.jpg" width="49%" alt="The Customise drawer with background photos">
  <img src="docs/store-assets/3-game-room.jpg" width="49%" alt="The Game Room">
</p>
<p align="center">
  <img src="docs/store-assets/4-tools.jpg" width="49%" alt="Focus timer and tasks on the new tab">
  <img src="docs/store-assets/5-calm.jpg" width="49%" alt="The Breathe widget on a calm beach photo">
</p>

## Contents

[Why Stilltab](#why-stilltab) · [Features](#features) · [Install](#install) · [Privacy](#privacy-in-short) · [Development](#development) · [Project layout](#project-layout) · [Tech stack](#tech-stack) · [Contributing](#contributing) · [Support the project](#support-the-project) · [Licence](#licence)

## Why Stilltab

Most new-tab extensions want an account, a server and a lot of permissions. Stilltab does the opposite:

- **Calm by default.** One quiet page. Everything else is a click away and off until you want it.
- **Private by design.** There is no Stilltab server to receive anything. No analytics, ads, telemetry or crash reporting.
- **Honest permissions.** One install prompt (Chrome's own location wording, see [why](docs/PERMISSIONS.md)). Everything else is asked for at the moment you use the feature, one host at a time. There is no permission to read every website.
- **Yours to change.** Free, open source, and built so that you can read, fork and extend it.

## Features

**Make it yours**
- Backgrounds: bundled photos, animated scenes, looping videos, solid colours, your own image or video, and an optional daily photo from Wikimedia Commons (off until you turn it on)
- Digital or analogue clock with font choices, a greeting and a quote
- Light and dark looks, a custom tab title and icon, and your own CSS
- Profiles for work and home, swipeable screens, hot corners and an idle screensaver

**Get around fast**
- Search through your browser's default provider, or Google, DuckDuckGo, Bing or Ecosia
- Drag-and-drop shortcuts with icons from Chrome's own cache (no third-party icon service)
- A command palette that can also suggest your bookmarks and most-visited sites, if you allow it

**Small tools, close by**
- Tasks, a Pomodoro focus timer with optional ambient sound and end-of-session notifications
- Breathing exercises, notes, a daily intention, a gratitude line, countdowns, world clocks and a calculator
- Weather that starts from your time zone's city; search another place or use your location
- Calendar (a private iCal link from Google, Outlook, iCloud or Proton) and Todoist
- Tab stash: save a window's tabs to a list and reopen them later
- A drag-and-resize widget canvas and a widget builder

**Game Room**
- 30 quiet, offline games (Sudoku, chess, 2048, word puzzles, arcade classics and more) with levels, XP, achievements and daily and weekly challenges. [Details](docs/GAME-ROOM.md)

**Your data, your control**
- Backup and restore to a file, recovery snapshots, optional settings sync through Chrome's own sync, and "Erase all data"
- Everything is stored in `chrome.storage.local` on your device

The full, verified list is in [`docs/STORE-LISTING.md`](docs/STORE-LISTING.md).

## Install

**[Add Stilltab to Chrome from the Chrome Web Store](https://chromewebstore.google.com/detail/stilltab/oenifghkonhcpicdcpcpfnkmihjfeajd)**. It is free, and Chrome keeps it up to date. Stilltab needs Chrome 120 or newer.

Chrome allows one new-tab extension at a time, so turn off any other before you open a new tab.

**Build it yourself** (for contributors): follow [Development](#development), then load the extension unpacked.

## Privacy in short

- No accounts, analytics, advertising, telemetry or crash reporting. There is no Stilltab server.
- Tasks, notes, settings and layout stay on your device.
- Outside services are contacted only for features you use: Open-Meteo (weather, on by default), BigDataCloud (only if you tap "Use my location"), Wikimedia Commons (optional daily photo), and your calendar provider or Todoist if you connect them.
- Tabs, bookmarks and most-visited sites are read only when you use the feature that needs them, after you grant the optional permission.

Details: [`docs/PRIVACY.md`](docs/PRIVACY.md) (what is stored and sent) and [`docs/PERMISSIONS.md`](docs/PERMISSIONS.md) (every permission and why).

## Development

You need **Node.js 22 or newer** and npm.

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

| Command | What it does |
|---|---|
| `npm run dev` | Extension dev build with rebuild on change |
| `npm run dev:web` | The same UI as a plain web page at <http://localhost:5199> (quick UI work, no Chrome APIs) |
| `npm run dev -w @stilltab/web` | The website at <http://localhost:3000> |
| `npm run build` | Production extension build in `apps/extension/.output/chrome-mv3` |
| `npm run check` | Prettier, ESLint (including architecture boundaries), typecheck, unit tests and build. Run before every pull request |
| `npm run test:e2e -w @stilltab/extension` | Builds the extension and runs the Playwright tests (needs `npx playwright install chromium` once) |
| `npm run zip -w @stilltab/extension` | Packages the extension for upload |

The website needs no environment variables to run. The full guide is [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md).

## Project layout

| Path | What it is |
|---|---|
| [`apps/extension`](apps/extension) | The new-tab app, packaged as a Chrome Manifest V3 extension with [WXT](https://wxt.dev) |
| [`apps/web`](apps/web) | The website: landing page, blog and feature guides, privacy policy, terms, support, and an online demo at `/try` |
| [`packages/core`](packages/core) | Framework-free domain logic: workspace model and migrations, timer, tasks, layout, games, sync merge. Unit-tested |
| [`packages/ui`](packages/ui) | Design tokens, Tailwind theme and accessible primitives shared by the extension and website |
| [`docs/`](docs/README.md) | Architecture, privacy, permissions, design, release process |

How the pieces fit, with diagrams: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Tech stack

TypeScript · React 19 · Vite · Tailwind CSS 4 · [WXT](https://wxt.dev) (Manifest V3) · Next.js (website) · Zod · Vitest · Playwright and axe for browser and accessibility tests · npm workspaces · GitHub Actions

## Contributing

Bug reports, ideas and pull requests are welcome.

1. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).
2. Open an [issue](https://github.com/pranaybathini/StillTab/issues/new/choose) for a bug or a feature idea, or pick one that is already open.
3. Run `npm run check` before you open a pull request.

Please report security problems privately, as described in [`SECURITY.md`](SECURITY.md).

## Support the project

Stilltab is free and has no ads, no tracking and no paid tier. If it makes your new tab nicer and you would like to help keep it going, any of these is appreciated, and so is a star on the repository or a review once it is on the Web Store.

[![Sponsor on GitHub](https://img.shields.io/badge/Sponsor-GitHub-ea4aaa?logo=githubsponsors&logoColor=white&style=for-the-badge)](https://github.com/sponsors/pranaybathini)
[![Support on Ko-fi](https://img.shields.io/badge/Support-Ko--fi-FF5E5B?logo=kofi&logoColor=white&style=for-the-badge)](https://ko-fi.com/pranaybathini)
[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?logo=buymeacoffee&logoColor=black&style=for-the-badge)](https://buymeacoffee.com/pranaybathini)

More ways to give (including UPI) are on the [support page](https://stilltab.pranaybathini.com/support).

## Licence

Stilltab's source code is licensed under the **GNU General Public License v3.0 only** ([`LICENSE`](LICENSE)).

Bundled photos, videos, sounds and fonts are **third-party works under their own licences**, not GPL. [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) lists what is included, where it came from and what you may do with it.

The GPL does not grant any trademark rights in the Stilltab name or icon.
