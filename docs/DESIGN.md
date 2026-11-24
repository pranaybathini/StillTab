# Stilltab design foundation

Working notes for the visual language used by the prototype. Tokens live in `packages/ui/src/styles/tokens.css`. Every component references them through Tailwind utilities (`bg-surface`, `text-fg-muted`, `rounded-tile`, `shadow-float`), so there are no hard-coded hex values in components.

## Directions explored

| Direction | Idea | Why it wasn't chosen |
|---|---|---|
| **A. Gallery** | The photo sits in a paper matte, like a framed print. The clock is set small, like a museum label. | Very distinctive, but it gives up screen space and immersion, and it gets fussy on small windows. |
| **B. Window** ✅ | The photo fills the screen and a single large clock is the focal point. Controls stay hidden until needed. | Chosen. It's the most familiar pattern, so the typography, restraint and widget model have to carry the identity. |
| **C. Paper** | Tonal paper and strong type, with no photo by default. | It contradicts the photographic default. It survives as the "Plain" backgrounds. |

## Principles

1. **One focal point.** The clock is the only loud thing. Everything else is small, quiet and set in sentence case.
2. **One surface at a time.** Widgets wait in a dock and open as a single sheet. Pinning is opt-in, and pinned widgets fade away while a sheet is open.
3. **Two layers of colour.** `canvas-*` tokens are for text that sits on the photo; they're always legible and get a soft text shadow. `surface`/`fg` tokens are for panels. A paper background flips the canvas ink to dark (`data-ink`).
4. **Calm motion.** One entrance per surface (fade and 6px rise, 260ms). The photo cross-fades over 1.2s. Hover only changes colour or lifts by 2px. `prefers-reduced-motion` turns all of it off, and the breathing widget falls back to text.
5. **Local and honest.** "Saved on this device", sample weather is labelled as sample data, and an export backup is always available.

## Tokens

**Palette.** Mist `#f2f3f0`, Stone `#d9d8d2`, Slate `#5b625e`, Pine `#1f2523`, Night `#1a1d1f`, Lichen `#c9d6b4` (accent on dark), Moss `#4e6b4b` (accent on light).
There are four curated accents (Lichen, Tide, Dune, Heather), each tuned separately for dark and light panels.

**Type.**
- **Fraunces** (variable, `SOFT 100`, `opsz 144`): the clock, greeting and widget numerals.
- **Figtree:** all UI text.
- **Bodoni Moda:** the optional "Editorial" clock.

All fonts are bundled through `@fontsource`; nothing loads from a font CDN.
The scale is ~1.2 from a 15px base: 11, 12, 13, **15**, 18, 22, 32, and the clock at clamp(88px, 13vw, 176px).

**Spacing.** A 4px grid using Tailwind's default scale. Page edges use `--st-edge` (20 to 40px), and the central column is 42rem wide.

**Radii.** These vary with size and are not uniform:

| Element | Radius |
|---|---|
| Field | 10 |
| Control | 12 |
| Shortcut tile | 18 |
| Surface (sheets, drawer, dialogs) | 22 |
| Search and dock | pill |

**Elevation.** `shadow-soft` is for small raised things; `shadow-float` is for sheets and dialogs. Surfaces use a light 22px blur only so the photo stays readable behind them. Popovers and dialogs are near-opaque (`st-surface-solid`).

**States.**
- **Hover:** the background moves one step (`surface-hover` / `canvas-chip-hover`).
- **Focus:** a 2px accent outline with a 2px offset.
- **Active:** scale 0.98.
- **Selected:** a 2px accent ring or an accent fill.

## Widget system

Dropdowns use one custom `Select` (listbox) primitive rendered into a floating layer, so they match the UI and are never clipped by a scrolling sheet.

The accent tints every panel slightly (6% mix) as well as buttons, switches and the active dock item. The clock as a whole takes the accent too: its ink is the canvas colour mixed 60% with the accent's pale variant (the dark variant on light paper backgrounds), so changing the accent visibly changes the clock, not just a detail of it.

Every widget is a `WidgetDef` (`apps/extension/src/features/widgets/registry.tsx`) with an id, title, description, icon and component. The dock, the pinned column and Studio all read from this registry. `WidgetFrame` gives every widget the same header, padding and pin/close actions, plus an error boundary. This is the seam where the PRD's declarative widget definitions will plug in later.

## Layouts

- **Centred:** everything in one column.
- **Anchored:** the clock, search and shortcuts sit low on the left so the photo leads.
- **Quiet:** only the time shows until you move the mouse; everything else fades back in on activity.

Pinned widgets live in a left and a right column at ≥1280px. You drag them by a handle to reorder them or to switch sides. Below 1280px they stay in the dock. The clock scales with both the width and the height of the window, so short laptop screens don't crowd the search and shortcuts.
