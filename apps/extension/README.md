# @stilltab/extension

The new-tab app, packaged as a Chrome MV3 extension with WXT (`src/entrypoints/`). See the root `README.md` for how to load it, and `docs/ARCHITECTURE.md` for how the code is organised.

## What to try

- **Search:** press `/` anywhere. Type a site name (`github.com`) to go straight there, or text to search.
- **Shortcuts:** *Add* to create one; hover a tile for the pencil (or right-click) to edit or remove, with Undo.
- **Dock (bottom right):** Tasks, Focus, Breathe. A running session shows its countdown and survives a reload.
- **Focus timer:** hover the ring for −/+ one minute, click the time to type one (`40` or `12:30`), scroll to nudge.
  Pick an ambient sound; with "Play with the timer" on it starts and stops with your sessions.
- **Breathe:** pick a pattern and duration. *Guidance sound* is optional (off by default): a soft tone that rises as you breathe in and falls as you breathe out, and/or bells. It starts only when you press Begin.
- **Weather (top right):** pick a city by name, or choose "Use my location" (the browser asks once; the place then follows the device and refreshes quietly on new tabs).
- **Pinned widgets:** pin from a widget's header or Customise → Widgets; drag by the handle (or use arrow keys).
- **Customise (top right):** photo, style, layout, widgets, export backup, reset.

## Storage and network

- In the extension, data lives in `chrome.storage.local` through `src/shared/platform/storage.ts` (the plain web build falls back to `localStorage`). Writes from tabs and the service worker are serialised with a Web Lock and merged, and earlier versions are kept as recoverable snapshots.
- Photos, videos, sounds and fonts ship inside the extension. Weather comes from Open-Meteo (and BigDataCloud if you use device location); the optional daily photo from Wikimedia Commons. Everything else stays on the device. See `docs/PRIVACY.md`.
- Site icons come from Chrome's own `_favicon` API (extension only; the web build shows letter tiles). No third-party icon service is used.
- Rain, river, ocean, fire and city sounds are bundled files (CC0 recordings, plus generated fire and city; rebuild with `scripts/build-media.mjs`). The two video backgrounds are Mixkit clips; the other ambient sounds are synthesised with Web Audio (`features/widgets/focus/ambience.ts`). Licences: `THIRD_PARTY_NOTICES.md`.
