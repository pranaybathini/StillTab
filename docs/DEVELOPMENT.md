# Development guide

## Prerequisites

- **Node.js 22 or newer** (`engines` in `package.json`) with npm. Dependencies are managed with npm workspaces; there is no pnpm or yarn setup.
- **Chrome 120 or newer** (the manifest's `minimum_chrome_version`) to load the extension.
- For the browser tests: `npx playwright install chromium` once.

No account, API key or environment variable is needed to build or run the extension or the website. Optionally copy
`apps/web/.env.example` to `apps/web/.env.local` to set `NEXT_PUBLIC_SITE_URL` or override `NEXT_PUBLIC_CWS_URL`.

## Install and run

```bash
git clone https://github.com/pranaybathini/StillTab.git
cd StillTab
npm install                      # also runs `wxt prepare` for the extension
```

### The extension

```bash
npm run dev                      # WXT dev build -> apps/extension/.output/chrome-mv3-dev
```

Open `chrome://extensions`, enable **Developer mode**, **Load unpacked**, choose `apps/extension/.output/chrome-mv3-dev`.
WXT does not launch Chrome for you (Chrome 137+ ignores `--load-extension`), so load it once; after that, changes rebuild and the
extension reloads (press Alt+R on the extensions page if it does not). Chrome allows one new-tab extension at a time.

For quick UI work without Chrome, `npm run dev:web` serves the same app at <http://localhost:5199> with `localStorage` instead of
`chrome.storage`; Chrome-only features (favicons, tabs, alarms, notifications) are limited there.

### The website

```bash
npm run dev -w @stilltab/web     # http://localhost:3000
```

The `predev` step builds the extension's web build into `apps/web/public/try` (git-ignored) for the `/try` demo. Note that the root
`npm run dev` starts the extension, not the website.

## Checks

| Command | Scope |
|---|---|
| `npm run format:check` / `npm run format` | Prettier |
| `npm run lint` | ESLint, including the architecture import boundaries |
| `npm run typecheck` | TypeScript in every workspace |
| `npm test` | Vitest unit tests in every workspace (`packages/core` holds most) |
| `npm run build` | Production extension build in `apps/extension/.output/chrome-mv3` |
| `npm run check` | All of the above, in order. CI runs it |
| `npm run build -w @stilltab/web` | Production website build |
| `npm run test:e2e -w @stilltab/extension` | Builds the extension and runs the Playwright tests in `apps/extension/e2e` against it, including accessibility (axe), data integrity, weather/location and multi-tab concurrency |
| `npm audit` | Dependency vulnerabilities |

Run a single unit test file with `npx vitest run path/to/file.test.ts` from the workspace directory.

## Layout

See [ARCHITECTURE.md](ARCHITECTURE.md) for the layout, dependency rules, data flow and how to add a widget. In short:
`packages/core` (pure logic, no browser APIs), `packages/ui` (tokens and primitives), `apps/extension` (the new tab, one folder per
feature under `src/features`, Chrome API access only in `src/shared/platform`), `apps/web` (Next.js site).

## Packaging

```bash
npm run build
npm run zip -w @stilltab/extension     # writes apps/extension/.output/stilltabextension-<version>-chrome.zip
```

Release steps: [RELEASING.md](RELEASING.md).

## Troubleshooting

- *Chrome says "Manifest file is missing or unreadable"*: you chose the wrong folder; pick `.output/chrome-mv3-dev` or `.output/chrome-mv3`, not `.output`.
- *The new tab is not Stilltab*: another new-tab extension is active, or you are in an Incognito window (extensions do not override those unless allowed).
- *Port 5199 or 3000 in use*: the dev web build uses a fixed port on purpose (browsers keep service workers per address); stop the other process.
- *Playwright cannot find a browser*: run `npx playwright install chromium`.
