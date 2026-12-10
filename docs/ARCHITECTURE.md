# Architecture and conventions

How the code is organised today.

## Overview

```mermaid
flowchart LR
  subgraph Browser["Chrome (user's device)"]
    NT["New tab page<br/>apps/extension (React)"]
    SW["Service worker<br/>entrypoints/background.ts"]
    ST[("chrome.storage.local<br/>IndexedDB")]
    SY[("chrome.storage.sync<br/>optional")]
    LK{{"Web Lock<br/>stilltab:workspace"}}
  end
  CORE["packages/core<br/>pure domain logic"]
  UI["packages/ui<br/>tokens and primitives"]
  WEB["apps/web (Next.js)<br/>site, blog, /try demo"]

  NT -- "reads and writes" --> ST
  SW -- "focus alarm completes session" --> ST
  NT --- LK
  SW --- LK
  NT -. "settings subset, if enabled" .-> SY
  NT --> CORE
  SW --> CORE
  NT --> UI
  WEB --> CORE
  WEB --> UI
  WEB -. "bundles web build as /try" .-> NT

  NT -- "weather" --> OM["Open-Meteo / BigDataCloud"]
  NT -- "daily photo (opt-in)" --> WM["Wikimedia Commons"]
  NT -- "optional host permission" --> INT["Calendar iCal feed / Todoist"]
```

Everything the user creates lives in the browser. There is no Stilltab server: the website is static content and the demo. Network
requests, their triggers and what they carry are listed in [PRIVACY.md](PRIVACY.md); permissions in [PERMISSIONS.md](PERMISSIONS.md).

### Data flow and storage

```mermaid
sequenceDiagram
  participant UI as Component
  participant Store as state/store.ts (zustand)
  participant Core as packages/core
  participant Plat as shared/platform/storage.ts
  participant Area as chrome.storage.local
  UI->>Store: call an action
  Store->>Core: pure transition(workspace, input, now)
  Core-->>Store: next workspace
  Store->>Plat: save
  Plat->>Plat: take Web Lock, read stored, three-way merge (core/mergeStored.ts)
  Plat->>Area: set workspace; drop oldest snapshots if the quota is hit
  Area-->>Plat: ok or failure
  Plat-->>UI: failure surfaces a persistent warning with "Try again"
```

- One versioned workspace JSON (`stilltab:workspace`) plus rolling snapshots (`stilltab:snapshots`), profiles, stashes, secrets
  (`stilltab:secret:*`, never exported or synced) and disposable caches (`stilltab:cache:*`). The full table is in [PRIVACY.md](PRIVACY.md).
- On load, data goes through migrations and strict zod schemas (`packages/core`); imports use the same sanitisers.
- Tabs and the service worker serialise writes with a Web Lock and merge field by field, so two tabs do not overwrite each other.
- Backup and restore (Customise) export the current profile without secrets and offer Undo after a restore.
- Cross-tab updates: each page listens to `chrome.storage.onChanged` and merges what another tab or the service worker saved, keeping its own unsaved changes.
- Optional sync writes a whitelisted subset to `chrome.storage.sync` (`core/sync`, `features/sync`).

### Key decisions

The dated decision log is at the bottom of this file; the main ones: data stays on the device; logic is pure and unit-tested in
`packages/core`; the timer completes in the service worker through `chrome.alarms`; permissions are optional and asked at the point of use;
there is no paid tier, account system or backend.

## Repository layout

```
apps/
  extension/            New-tab app. React + Vite now; WXT wrapper when we build the MV3 package.
    src/
      entrypoints/      WXT entrypoints: newtab/ (page + render root) and background.ts (service worker, empty so far).
      app/              Composition root: App.tsx, global CSS entry.
      features/         One folder per user-facing feature.
        home/             Clock, search, shortcuts, top bar, background.
        studio/           Customise drawer (shell + tabs/*), backup download.
        widgets/          Widget runtime.
          registry.tsx      The widget catalogue (the future seam for declarative definitions).
          shell/            Dock, pinned column, frame, error boundary, drag state.
          <widget>/         tasks, focus, breathe, notes, intention, clocks, weather.
      shared/           Extension-wide infrastructure with no feature knowledge.
        platform/         storage, favicon, image helpers (the seams to Chrome APIs).
        toast/
      state/            The persisted workspace store and selectors.
      data/             Static catalogues: backgrounds, shortcut icons.
packages/
  core/                 Domain model + pure logic. No React, no browser APIs beyond URL/crypto. Unit-tested.
  ui/                   Design tokens, Tailwind theme, primitives, generic hooks. Shared with the website.
docs/
```

`apps/web` is the Next.js website (landing page, blog and feature guides, policies, the `/try` demo). It depends on `ui` and `core`, and bundles the extension's web build as the demo (`npm run build:demo`).

## Dependency rules

```
apps/*  →  packages/ui, packages/core
packages/ui    → (nothing in this repo)
packages/core  → (nothing in this repo)
features/*     → shared, state, @stilltab/*; never another feature, except through widgets/registry
shared/*       → @stilltab/* only
```

- `core` and `ui` must never import from an app. If a package needs something from an app, the design is wrong.
- `features/widgets` is the widget runtime and is the one feature others may depend on (the top bar hosts the weather widget; Studio lists the registry).
  Widgets never import from `home` or `studio`, and individual widgets do not import each other.
- Known exceptions: the command palette (`features/palette`) and the dock import profiles, screens and widgets features; `studio/workspaceActions.ts` orchestrates reset/restore across profiles; sync lives in `features/sync` + `core/sync` behind `shared/platform/syncStorage.ts`.
- Other features do not import each other. If two features need the same thing, it belongs in `shared`, `state`, `ui` or `core`.
- Known exceptions to clean up when touched: `studio/tabs/LayoutTab` imports `ENGINES` from `home/Search` (move to `data/`);
  `widgets/shell/Dock` imports `useFocusRemaining` from the focus widget to show the countdown (expose it through the registry instead).
- Cross-folder imports inside the extension use the `@/` alias; same-folder imports use `./`. No `../..` chains.
- These rules are enforced by `npm run lint` (`eslint.config.mjs`). The two documented exceptions (ENGINES import in `LayoutTab`, `Dock` -> focus hook) are labelled blocks at the bottom of that file. `home/TopBar` also imports `widgets/weather` and `widgets/shell`, allowed because widgets is the one feature others may depend on.

## Where logic lives

| Kind | Home | Why |
|---|---|---|
| Rules and calculations (timer, pin order, task changes, migrations, URL safety) | `packages/core` | Pure functions with explicit inputs (including `now`), so they are unit-testable and can later run in the service worker or on the site. |
| Wiring rules to state | `apps/extension/src/state/store.ts` | A thin adapter. No business rules here. |
| Rendering | `features/**` | Components read from the store and call actions. |
| Talking to the browser (storage, favicons, images, later alarms/notifications) | `shared/platform` | One seam per capability, so swapping `localStorage` for `chrome.storage` touches one file. |

Rules for changing state: components never mutate the persisted workspace directly; they call a store action, which calls a `core` function.

## Conventions

- **TypeScript strict**, no `any`. Types describing user data live in `core/src/types.ts` (the single workspace shape; there is no editor-only model).
- **Time is a parameter.** Any function that depends on "now" takes it as an argument.
- **Additive persistence changes.** Bump `WORKSPACE_VERSION`, add a step to `migrate`, add a test. Never drop user fields.
- **Styling via tokens.** Components use token-backed Tailwind utilities (`bg-surface`, `text-fg-muted`); no hard-coded colours.
- **Accessibility is part of done:** visible focus, labels on icon buttons, `prefers-reduced-motion` respected.
- **Naming:** components `PascalCase.tsx`; hooks `useThing.ts`; non-React modules `camelCase.ts`; one exported component per file unless tiny and private.
- **Comments explain why**, not what. Keep file size under roughly 250 lines; split by responsibility, not by line count.
- **No arbitrary remote code, `dangerouslySetInnerHTML`, or inline scripts**.

## Commands

```bash
npm run dev          # WXT dev build -> .output/chrome-mv3-dev (load unpacked once)
npm run dev:web      # same UI as a plain web page on :5199, useful for quick UI work
npm run lint         # ESLint incl. architecture boundaries; `format:check` reports Prettier drift (not in `check` yet)
npm run typecheck    # all workspaces
npm test             # core unit tests (vitest)
npm run build        # production extension build -> .output/chrome-mv3
npm run check        # all of the above; must pass before a change is finished
```

Extension E2E tests must use a Chromium build (Playwright's, or Chrome for Testing), not branded Chrome, for the same reason.

Package manager: **npm workspaces**.

## The widget canvas

Geometry is pure and tested in `packages/core/src/placement.ts` (`resolveRect`, `resizeRect`, `autoPlace`, `toRect`/`fromRect`): positions are stored as fractions of the free space (`workspace.placements`, per widget) so they survive window resizes. The hard zones are the top bar, the dock and the focus area (clock, greeting, quote, search, shortcuts); `App.tsx` passes all three refs to `Canvas`. The focus area is measured as the box of what is actually drawn (`shell/contentBounds.ts`, via `data-zone-content`), not the full-width column, and is re-measured by `ResizeObserver` (element and parent) and on layout/shortcut changes. Drag, resize, keyboard move, auto-arrange, pin placement and saved layouts all resolve against it with the existing `ZONE_MARGIN` (16 px) inside the canvas's 12 px inset; saved overlapping layouts are only *displayed* nudged out (placements are not rewritten). Pinned widgets that fit nowhere clear of the zones (windows around 1024 px wide) are shown in the dock instead. Other widgets are *soft*: on layout they are avoided by a short nudge (`SOFT_REACH`); on drop (`resolveDrop`) the dropped widget goes to the nearest free spot at any distance while the others stay put. New widgets, picker drops and "Reset position" use `DEFAULT_WIDGET_WIDTH` (320). Double-click on the resize handle returns to auto height with the top edge fixed. There are no columns: every pinned widget is drawn by `features/widgets/shell/Canvas.tsx`, which measures the focus area, auto-places widgets that have no saved placement, and lays the rest out. `canvasInteraction.ts` handles pointer and keyboard: during a drag the element follows the pointer via a transform written once per animation frame (no React render per move) and the focus-area rule is applied on release with a short glide; listeners are on `window`. `canvasStore.ts` is transient state only (`pinned.left/right` still exist in the data for compatibility, but side no longer matters; order is placement order).

## How to add a first-party widget (today)

1. Pure rules, if any, go in `packages/core` with tests; add the id to `WidgetId` and `WIDGET_ORDER`.
2. Create `features/widgets/<name>/<Name>Widget.tsx`, rendered inside `WidgetFrame`.
3. Register it in `features/widgets/registry.tsx`.
4. Persisted data goes in the `Workspace` type with a migration step.

**Declarative path (Intention, Notes):** write `features/widgets/<name>/definition.ts` (a `widgetDefinition` from `packages/core/src/widgetDefinition`, data-only, strict schema), add the id to `WIDGET_ORDER` in `core/src/widgets.ts` (`FirstPartyId` is derived from it; `WidgetId` also allows user-built `custom:<id>` widgets), and add one `defineFirstParty(def, icon)` line in `registry.tsx`. Data fields are stored in `workspace.widgetData[widgetId][field]` automatically (export, import, snapshots and validation already cover it); only widgets whose data predates the bucket pass a legacy `bind` (Notes, Intention). A new block type is one entry in `BLOCK_SCHEMAS` plus one renderer in `widgets/runtime/blocks.tsx`. Widgets that need timers, fetching, lists or audio stay hand-written.

## Dock, picker and resize

- **Dock** (`features/widgets/shell/Dock.tsx`): round buttons: `+` (Customise), Widgets (opens `features/widgets/picker/`), screen dots and a profile button (moved here from the top bar and the page bottom). Enabled but unpinned widgets are icon buttons (max 5, then "N more"). The Studio no longer has a Widgets tab; the picker owns enabling, pinning and "Create widget" (the dock imports picker, builder, screens and profiles: lint allows it).
- **Resize:** 8 handles; geometry is `resizeRectFrom` in `core/placement.ts`; live size via CSS variables `--rz-w/--rz-h`; Alt+Shift+Arrow resizes by keyboard; max width is max(560, 70% of canvas).
- **Screen switching** is configurable (`workspace.screenNav`, pure logic in `core/swipe.ts`).
- **Plain colour:** background id `solid:#rrggbb` (`core/solidColor.ts`), no extra field.

## Profiles, screens and custom widgets

- **Profiles** (`core/profiles.ts`, `shared/platform/profilesStorage.ts`): the live workspace stays at `stilltab:workspace`. The profile index is `stilltab:profiles`; each inactive profile's workspace is `stilltab:profile:<id>`. Switching parks the outgoing copy first, then replaces the live workspace. Secrets are global; backups cover the current profile only.
- **Screens** (`core/screens.ts`, `core/swipe.ts`): top-level `pinned`/`placements` always describe the active screen; other screens are parked in `workspace.screens` and swapped by `activateScreen`. A widget lives on exactly one screen. Gestures are pure decision functions in core.
- **Custom widgets** (`core/customWidgets.ts`, `features/widgets/builder/`): definitions live in `workspace.customWidgets`, validated through the same strict widget-definition schema on every load and import. `useWidgetCatalogue()` merges them with the first-party registry.
- **Live backgrounds** (`features/home/liveScenes.ts`): canvas scenes instead of video files (no licence or size cost). Real video clips need licensed files plus ffmpeg.
- **Weather location:** time-zone guess (approximate, shown with `~`) or the user's tap on "Use my location" (optional `geolocation` permission).

## Decision log

| Date | Decision | Reason |
|---|---|---|
| 2026-11-23 | Workspace persists in `chrome.storage.local` with rolling snapshots; the focus timer completes in the service worker via `chrome.alarms`; search uses `chrome.search`; weather is typed-city only. | Data survives site-data clearing, the timer survives a closed tab, fewer permissions and no location. |
| 2026-11-23 | Monorepo with npm workspaces: `apps/extension`, `packages/core`, `packages/ui`. | Site and extension must share tokens, primitives and the widget contract. pnpm not installed; switch is mechanical. |
| 2026-11-23 | `core` holds the workspace schema, migrations and all state transitions as pure functions. | Testable timer maths and a single versioned workspace; also lets a service worker reuse the rules. |
| 2026-11-23 | WXT is the extension build; `npm run dev` does not auto-launch Chrome (Chrome 137+ ignores `--load-extension`), so the dev build is loaded unpacked once. A plain-web `dev:web` target is kept. | Makes the product loadable as a real new tab now; the web target stays useful for UI work and a future site demo. |
| 2026-11-23 | Favicons come from Chrome's `_favicon` API with a letter-tile fallback; default shortcuts use the bundled icon set. Clock default is the system font (`system-ui`): Apple's SF fonts cannot be bundled (licence) and `ui-rounded`/`SF Pro Rounded` do not resolve in Chrome on macOS (tested). | No third-party requests for icons; Apple look on Apple devices. |
| 2026-11-23 | `@/` path alias in the extension. | Matches WXT's convention and removes relative-import chains. |
