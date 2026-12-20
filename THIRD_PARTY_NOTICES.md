# Third-party notices

Stilltab's own source code is licensed under GPL-3.0-only (see [`LICENSE`](LICENSE)). That licence does **not** cover the
third-party material listed here. Each item keeps its own licence. Nothing in this file relicenses anything.

This file records what the repository shows and what has been checked. Where evidence is missing it says so, and those
items are collected under [Open items](#open-items-needing-the-maintainers-confirmation).

Last reviewed: 2026-12-10.

## 1. npm dependencies

Resolved versions are in `package-lock.json`. A scan of the lockfile on 2026-12-10 found:

| Licence | Packages | Notes |
|---|---|---|
| MIT, ISC, BSD-2/3-Clause, 0BSD, Apache-2.0, BlueOak-1.0.0 | the large majority | Permissive and compatible with GPL-3.0. |
| MPL-2.0 | 14 | Development tooling only (Lightning CSS, axe-core). Compatible with GPL-3.0; not shipped. |
| LGPL-3.0-or-later | `@img/sharp-libvips-*` (10) and related | Optional native binaries pulled in by Next.js image optimisation for the website. Not part of the extension. |
| CC-BY-4.0 | `caniuse-lite` | Browser-support data used by build tooling. Not shipped. |
| OFL-1.1 | 8 `@fontsource*` font packages | See fonts below. |

Runtime libraries that end up in the shipped **extension**: React, React DOM, zustand, lucide-react (ISC), zod, and the fonts below.
Runtime libraries of the **website**: Next.js, React, Motion and Phosphor Icons (MIT).

Re-run the scan after dependency changes:

```bash
node -e 'const l=require("./package-lock.json").packages;const c={};for(const[k,v]of Object.entries(l))if(k)c[v.license||"UNKNOWN"]=(c[v.license||"UNKNOWN"]||0)+1;console.log(c)'
```

(`UNKNOWN` entries are the first-party workspace links; the workspaces themselves declare `GPL-3.0-only`.)

## 2. Fonts

All fonts come from the [Fontsource](https://fontsource.org) packages and are licensed under the **SIL Open Font License 1.1**.
The OFL permits bundling and redistribution with software, provided the licence and copyright notices stay with the fonts.
Each package's own `LICENSE` file (in `node_modules/@fontsource*/<name>/`) is the authoritative text and copyright line.

| Package | Used in |
|---|---|
| `@fontsource-variable/nunito`, `@fontsource-variable/oswald`, `@fontsource-variable/outfit`, `@fontsource-variable/playfair-display`, `@fontsource/dm-mono` | Extension (clock and UI font choices) |
| `@fontsource-variable/bodoni-moda`, `@fontsource-variable/figtree`, `@fontsource-variable/fraunces` | `packages/ui`, used by the extension and the website |

## 3. Icons

| Item | Licence | Where |
|---|---|---|
| [Lucide](https://lucide.dev) (`lucide-react`) | ISC (portions MIT, from Feather) | Extension UI icons |
| [Phosphor Icons](https://phosphoricons.com) (`@phosphor-icons/react`) | MIT | Website |
| Stilltab icon (`apps/extension/public/icon/*`, `apps/extension/public/favicon.svg`, `apps/web/public/brand/*`, `docs/brand/*`) | First-party, see open items | Extension and website |

## 4. Background photographs (extension)

Twenty-three photographs in `apps/extension/public/backgrounds/*.avif` (with thumbnails in `thumbs/`), nine of them also in
`apps/web/public/photos/`. The repository records each as an **Unsplash** photo (the `src` field in
`apps/extension/src/data/backgrounds.ts`) and the extension shows a "… from Unsplash" credit line. Unsplash photos are used under the
[Unsplash License](https://unsplash.com/license): free to use, copy, modify and distribute, including commercially, without
permission or attribution, but **not** to be sold unmodified or compiled into a competing photo service. The Unsplash License is
not a free-software licence; these images sit beside the GPL code as separate works and are **not** GPL-licensed.

**What was checked (2026-12-10).** For every file, the image at `https://images.unsplash.com/photo-<id>` was downloaded and compared
with the JPEG bundled at the time (both scaled to 320x200, greyscale SSIM). All 23 matched (0.968 to 0.997), so each bundled file is the
photo served by Unsplash's image CDN under the id recorded in the code. Unsplash+ (paid) photos are served from a different host
(`plus.unsplash.com`), which is some evidence these are regular photos.

**Maintainer's statement.** The maintainer confirms all 23 are photos available under the regular (free) Unsplash License.
The Unsplash website blocks automated access and the CDN image carries no author or licence metadata, so this could not be
checked independently; photographer names and exact photo pages are not recorded in the repository.

| File | Title | Unsplash CDN id | Original JPEG match |
|---|---|---|---|
| `misty-hills.avif` | Low cloud over the hills | `photo-1470071459604-3b5ec3a7fe05` | 0.9937 |
| `above-clouds.avif` | Peaks above the clouds | `photo-1506905925346-21bda4d32df4` | 0.9958 |
| `milky-arch.avif` | Milky Way arch over the clouds | `photo-1709804889528-66d4e8f269f4` | 0.9691 |
| `milky-core.avif` | Milky Way core by the water | `photo-1778793576394-852bfefff4da` | 0.9767 |
| `forest-light.avif` | Path through the forest | `photo-1441974231531-c6227db76b6e` | 0.9953 |
| `still-lake.avif` | Boat on a turquoise lake | `photo-1501785888041-af3ef285b470` | 0.9949 |
| `meadow.avif` | Green valley at sunset | `photo-1472214103451-9374bd1c798e` | 0.9938 |
| `shoreline.avif` | Quiet shoreline | `photo-1507525428034-b723cf961d3e` | 0.9921 |
| `waterfall.avif` | Falls under the footbridge | `photo-1433086966358-54859d0ed716` | 0.9973 |
| `green-hills.avif` | Rolling green hills | `photo-1501854140801-50d01698950b` | 0.9945 |
| `pine-sunset.avif` | Pines at golden hour | `photo-1511497584788-876760111969` | 0.9908 |
| `snow-peaks.avif` | Snow peaks | `photo-1454496522488-7a8e488e8606` | 0.9958 |
| `mist-ridge.avif` | Peaks in the mist | `photo-1505765050516-f72dcac9c60e` | 0.9938 |
| `dolomites.avif` | Dolomite ridge at dusk | `photo-1508739773434-c26b3d09e071` | 0.9930 |
| `lake-dusk.avif` | Lone tree, violet lake | `photo-1494500764479-0c8f2919a3d8` | 0.9958 |
| `sunset-surf.avif` | Pink dusk on the surf | `photo-1475924156734-496f6cac6ec1` | 0.9958 |
| `deep-swell.avif` | Deep swell | `photo-1518837695005-2083093ee35b` | 0.9966 |
| `aurora-green.avif` | Green aurora | `photo-1742993493624-ac0f22810eb6` | 0.9842 |
| `aurora-teal.avif` | Teal aurora | `photo-1628818144466-856f7d477125` | 0.9946 |
| `nebula-red.avif` | Red nebula | `photo-1783327898796-aaa7a3a10b2d` | 0.9679 |
| `ripple-colour.avif` | Ripple colour | `photo-1618005182384-a83a8bd57fbe` | 0.9957 |
| `violet-haze.avif` | Violet haze | `photo-1557682250-33bd709cbe85` | 0.9941 |
| `city-dusk.avif` | Skyline at dusk | `photo-1514565131-fce0801e5785` | 0.9883 |

The optional **daily photo** is not bundled. At run time the extension downloads a featured picture from Wikimedia Commons and
shows its author, licence and link (`apps/extension/src/shared/platform/dailyPhoto.ts`).

## 5. Videos and sounds (extension)

**Videos.** Two looping video backgrounds from **Mixkit**, used under the
[Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree). That licence is **not CC0**: it permits commercial and
non-commercial use, modification, distribution and sub-licensing without attribution, and it applies to these two files only, not
to the GPL code.

| File | Source |
|---|---|
| `backgrounds/video/misty-forest.mp4` (+ `.avif` poster) | [Slow aerial tour through a mist covered forest](https://mixkit.co/free-stock-video/slow-aerial-tour-through-a-mist-covered-forest-28342/) |
| `backgrounds/video/beach-waves.mp4` (+ `.avif` poster) | [Waves coming to the beach](https://mixkit.co/free-stock-video/waves-coming-to-the-beach-5016/) |

Both clips retain the original 3840×2160 resolution and frame rate. The MP4 files contain AV1 video without audio.

**Sounds** (all CC0 or original; the earlier Mixkit sound files were removed). They are built by
`apps/extension/scripts/build-media.mjs`.

| Bundled file | Source | Licence |
|---|---|---|
| `sounds/ocean.mp3` | Audio of "Santa Rosa Island Waves" by Blervis (own work), [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Santa_Rosa_Island_Waves.webm) | CC0 1.0 |
| `backgrounds/video/misty-forest.mp3` | "Réveil des oiseaux" (morning bird chorus) by Joseph Sardin, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:R%C3%A9veil_des_oiseaux.ogg) (from lasonotheque.org) | CC0 1.0 |
| `sounds/rain.mp3` | "Light Rain Distant Thunder July 5th 2016" by kvgarlic, [Freesound 349454](https://freesound.org/people/kvgarlic/sounds/349454/) via [Commons](https://commons.wikimedia.org/wiki/File:Light_Rain_Distant_Thunder_July_5th_2016.wav) | CC0 1.0 |
| `sounds/river.mp3` | "stream-river-water-up-close" by jackthemurray, [Freesound 433589](https://freesound.org/people/jackthemurray/sounds/433589/) via [Commons](https://commons.wikimedia.org/wiki/File:433589_jackthemurray_stream-river-water-up-close.wav) | CC0 1.0 |
| `sounds/fire.mp3`, `sounds/city.mp3` | Generated from noise by `build-media.mjs`; no recordings used | Original work, GPL-3.0-only with the rest of the code |

The CC0 status is as stated on the Wikimedia Commons file pages (read through the Commons API on 2026-12-10); Commons relies on the
uploader's declaration. The clips were cut, re-encoded and made seamless. The Game Room's sounds and the white-noise option are
synthesised in code and need no licence.

## 6. Website images

`apps/web/public/blog/*.jpg`, `apps/web/public/setups/*.jpg` and `apps/web/public/shots/*.jpg` are screenshots of Stilltab itself with
sample data (they show the Unsplash backgrounds above and fictional tasks and names). They are made by
`apps/extension/scripts/capture-*.mjs`. `docs/store-assets/*.jpg` are Chrome Web Store screenshots and a promo tile made the same way.
They are covered by the licences of the photographs they contain. `apps/web/public/support/upi-qr.svg` is the maintainer's own
payment QR code.


## 7. Icon

`docs/brand/stilltab-icon.svg`, `apps/web/public/brand/icon.svg`, `apps/extension/public/favicon.svg` and the PNG icons derived
from them: a rounded square with a half sun over three horizontal lines, written as plain SVG shapes and gradients. The maintainer
confirmed (2026-12-10) that it can be released under GPL-3.0-only. It is first-party and covered by the repository licence.

## Open items

1. **Font licence text in builds.** The OFL asks that the licence travel with redistributed fonts. The `woff2` files in the built
   extension carry no licence text; this file and the Fontsource packages document it. Adding the OFL text to the packaged extension is
   the thorough fix.
2. **Contributor licensing.** Contributions are accepted under GPL-3.0-only (see [`CONTRIBUTING.md`](CONTRIBUTING.md)) with no CLA.
3. **New sounds by ear.** `fire` and `city` are generated and sound different from the earlier recordings; the maintainer should
   listen before release.
