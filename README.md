# Stilltab

A calm, art-directed new-tab workspace for Chrome, with a companion website for community widgets.
Working name; not brand-validated.

```bash
npm install
npm run dev          # builds the extension into apps/extension/.output/chrome-mv3-dev and hot-reloads it
npm run dev:web      # optional: the same UI as a plain web page at http://localhost:5199
npm run check        # typecheck + unit tests + production build (run before finishing any change)
```

## Load it in Chrome

1. Run `npm run dev` (or `npm run build` for a production build in `.output/chrome-mv3`).
2. Open `chrome://extensions`, switch on **Developer mode**, click **Load unpacked**.
3. Choose `apps/extension/.output/chrome-mv3-dev` (or `chrome-mv3`).
4. Open a new tab. If another new-tab extension is installed, Chrome allows only one to be active; disable the other.

After the first load, edits hot-reload; press **Alt+R** to reload the extension if needed.

| Path | What it is |
|---|---|
| `apps/extension` | The new-tab app (React + Vite). Becomes the Chrome MV3 extension via WXT. |
| `packages/core` | Framework-free domain model and logic (timer, tasks, layout, workspace migrations). Unit-tested. |
| `apps/web` | The companion site: landing page, privacy policy and terms. |
| `packages/ui` | Design tokens, Tailwind theme and accessible primitives, shared with the site. |
| `docs/` | PRD, architecture, design, research and the session log. **Start with `docs/README.md`.** |

`apps/web` is the companion site (Next.js: landing page, privacy policy, terms). Run it with `npm run dev -w @stilltab/web` (port 3000); the root `npm run dev` starts the extension, not the site.

## Game Room

Thirty games with Easy, Medium and Hard levels, shared XP and levels, achievements, a daily and a weekly challenge, and
per-game statistics, all kept on the device. Open it from the dock. How it is built, the full catalog, how to add a game, the
storage format and how it is tested: [`docs/GAME-ROOM.md`](docs/GAME-ROOM.md). What changed: [`CHANGELOG.md`](CHANGELOG.md).

