import { asset } from '@/shared/platform/asset'
export type PhotoCategory = 'nature' | 'mountains' | 'water' | 'sky' | 'abstract' | 'city'

export const PHOTO_CATEGORIES: { id: PhotoCategory; title: string }[] = [
  { id: 'nature', title: 'Nature' },
  { id: 'mountains', title: 'Mountains' },
  { id: 'water', title: 'Water' },
  { id: 'sky', title: 'Sky and space' },
  { id: 'abstract', title: 'Abstract' },
  { id: 'city', title: 'City' },
]

/** Per-image look, tuned by eye for clock legibility. */
type Look = {
  /** Dominant tone, painted while the image loads and if it fails. */
  tone: string
  /** Overlay strength (0–1). */
  overlay: number
  /** Where the overlay is heaviest: keeps text readable without flattening the image. */
  focus: 'bottom' | 'center'
}

export type Background =
  | ({
      id: string
      kind: 'photo'
      category: PhotoCategory
      title: string
      /** Unsplash photo id the bundled file came from (Unsplash License). */
      src: string
    } & Look)
  | ({
      id: string
      kind: 'video'
      title: string
      /** Where the clip came from and its licence (files: `public/backgrounds/video/<id>.mp4` + `<id>.avif` poster). */
      src: string
      /** The clip has no audio track, so this seamless loop (a path under `public/`) plays with it when the user turns sound on. */
      sound?: string
    } & Look)
  | ({
      id: string
      kind: 'live'
      title: string
      /** Drawn on a canvas by `features/home/liveScenes.ts`: no files, works offline. */
      scene: 'aurora' | 'stars' | 'waves'
      /** CSS gradient for the picker swatch. */
      preview: string
    } & Look)
  | { id: string; kind: 'paper'; title: string; tone: string; ink: 'light' | 'dark' }
  | { id: 'custom'; kind: 'custom'; title: string; tone: string }
  | { id: 'customVideo'; kind: 'customVideo'; title: string; tone: string }
  | { id: 'daily'; kind: 'daily'; title: string; tone: string }

/**
 * Photos ship inside the extension (`public/backgrounds/<id>.avif`, up to 3840 px wide, plus a ~480 px
 * `thumbs/<id>.jpg` for the picker), so the new tab works offline and never contacts a third party.
 * `src` records the Unsplash photo each file came from.
 */
export const photoUrl = (b: Extract<Background, { kind: 'photo' }>) => asset(`backgrounds/${b.id}.avif`)
export const thumbUrl = (b: Extract<Background, { kind: 'photo' }>) => asset(`backgrounds/thumbs/${b.id}.jpg`)
/** The matching sound loop of a built-in video, if it has one. */
export const soundUrl = (b: Extract<Background, { kind: 'video' }>) => (b.sound ? asset(b.sound) : null)
export const videoUrl = (b: Extract<Background, { kind: 'video' }>) => ({
  video: asset(`backgrounds/video/${b.id}.mp4`),
  poster: asset(`backgrounds/video/${b.id}.avif`),
})

/** The opt-in daily photo (cached from Wikimedia Commons; see shared/platform/dailyPhoto.ts). */
export const DAILY_BACKGROUND: Extract<Background, { kind: 'daily' }> = {
  id: 'daily',
  kind: 'daily',
  title: 'Daily photo',
  tone: '#2a2d2b',
}

export const CUSTOM_VIDEO_BACKGROUND: Extract<Background, { kind: 'customVideo' }> = {
  id: 'customVideo',
  kind: 'customVideo',
  title: 'Your video',
  tone: '#2a2d2b',
}

export const LIVE_BACKGROUNDS: Extract<Background, { kind: 'live' }>[] = [
  {
    id: 'live-aurora',
    kind: 'live',
    scene: 'aurora',
    title: 'Aurora',
    tone: '#07122a',
    overlay: 0.1,
    focus: 'center',
    preview: 'linear-gradient(160deg,#050a1c,#0f6b5a 55%,#5b3fa0)',
  },
  {
    id: 'live-stars',
    kind: 'live',
    scene: 'stars',
    title: 'Starfield',
    tone: '#070b18',
    overlay: 0.05,
    focus: 'center',
    preview: 'radial-gradient(circle at 50% 120%,#1b2a4a,#04060f 70%)',
  },
  {
    id: 'live-waves',
    kind: 'live',
    scene: 'waves',
    title: 'Dusk waves',
    tone: '#5b5a7a',
    overlay: 0.22,
    focus: 'center',
    preview: 'linear-gradient(180deg,#f2a97b,#9a6f8c 45%,#1e6f7a 70%,#0b2c3c)',
  },
]

export const BACKGROUNDS: Background[] = [
  ...LIVE_BACKGROUNDS,
  {
    id: 'misty-forest',
    kind: 'video',
    title: 'Mist over the pines',
    src: 'Mixkit, Stock Video Free License (mixkit.co/free-stock-video/slow-aerial-tour-through-a-mist-covered-forest-28342); 3840x2160 re-encode of the 4K original',
    // The sound is a CC0 morning bird chorus ("Réveil des oiseaux", Joseph Sardin, Wikimedia Commons), cut to a seamless 57 s loop by scripts/build-media.mjs.
    sound: 'backgrounds/video/misty-forest.mp3',
    tone: '#2b3a34',
    overlay: 0.22,
    focus: 'center',
  },
  {
    id: 'beach-waves',
    kind: 'video',
    title: 'Slow waves on the beach',
    src: 'Mixkit, Stock Video Free License (mixkit.co/free-stock-video/waves-coming-to-the-beach-5016); 3840x2160 re-encode of the 4K original',
    // sounds/ocean.mp3 is a CC0 recording ("Santa Rosa Island Waves", Wikimedia Commons).
    sound: 'sounds/ocean.mp3',
    tone: '#1f5f86',
    overlay: 0.2,
    focus: 'center',
  },
  {
    id: 'misty-hills',
    kind: 'photo',
    category: 'nature',
    title: 'Low cloud over the hills',
    src: '1470071459604-3b5ec3a7fe05',
    tone: '#56664a',
    overlay: 0.3,
    focus: 'center',
  },
  {
    id: 'above-clouds',
    kind: 'photo',
    category: 'mountains',
    title: 'Peaks above the clouds',
    src: '1506905925346-21bda4d32df4',
    tone: '#5d5a73',
    overlay: 0.3,
    focus: 'center',
  },
  {
    id: 'milky-arch',
    kind: 'photo',
    category: 'sky',
    title: 'Milky Way arch over the clouds',
    // Photo by Colin Watts, 4K (3840 px wide).
    src: '1709804889528-66d4e8f269f4',
    tone: '#1b3a78',
    overlay: 0.18,
    focus: 'bottom',
  },
  {
    id: 'milky-core',
    kind: 'photo',
    category: 'sky',
    title: 'Milky Way core by the water',
    // Photo by Dmytro Koplyk, 4K (3840 px wide).
    src: '1778793576394-852bfefff4da',
    tone: '#2a1f1e',
    overlay: 0.14,
    focus: 'bottom',
  },
  {
    id: 'forest-light',
    kind: 'photo',
    category: 'nature',
    title: 'Path through the forest',
    src: '1441974231531-c6227db76b6e',
    tone: '#3b4a2c',
    overlay: 0.32,
    focus: 'center',
  },
  {
    id: 'still-lake',
    kind: 'photo',
    category: 'water',
    title: 'Boat on a turquoise lake',
    src: '1501785888041-af3ef285b470',
    tone: '#3f7f80',
    overlay: 0.3,
    focus: 'bottom',
  },
  {
    id: 'meadow',
    kind: 'photo',
    category: 'nature',
    title: 'Green valley at sunset',
    src: '1472214103451-9374bd1c798e',
    tone: '#4f6a2a',
    overlay: 0.32,
    focus: 'bottom',
  },
  {
    id: 'shoreline',
    kind: 'photo',
    category: 'water',
    title: 'Quiet shoreline',
    src: '1507525428034-b723cf961d3e',
    tone: '#c3b5a3',
    overlay: 0.36,
    focus: 'center',
  },
  {
    id: 'waterfall',
    kind: 'photo',
    category: 'water',
    title: 'Falls under the footbridge',
    src: '1433086966358-54859d0ed716',
    tone: '#34433b',
    overlay: 0.3,
    focus: 'center',
  },
  {
    id: 'green-hills',
    kind: 'photo',
    category: 'nature',
    title: 'Rolling green hills',
    src: '1501854140801-50d01698950b',
    tone: '#3f6a24',
    overlay: 0.3,
    focus: 'center',
  },
  {
    id: 'pine-sunset',
    kind: 'photo',
    category: 'nature',
    title: 'Pines at golden hour',
    src: '1511497584788-876760111969',
    tone: '#4a5a40',
    overlay: 0.3,
    focus: 'center',
  },
  {
    id: 'snow-peaks',
    kind: 'photo',
    category: 'mountains',
    title: 'Snow peaks',
    src: '1454496522488-7a8e488e8606',
    tone: '#7a8aa6',
    overlay: 0.38,
    focus: 'center',
  },
  {
    id: 'mist-ridge',
    kind: 'photo',
    category: 'mountains',
    title: 'Peaks in the mist',
    src: '1505765050516-f72dcac9c60e',
    tone: '#9ba0a6',
    overlay: 0.42,
    focus: 'center',
  },
  {
    id: 'dolomites',
    kind: 'photo',
    category: 'mountains',
    title: 'Dolomite ridge at dusk',
    src: '1508739773434-c26b3d09e071',
    tone: '#4f8c96',
    overlay: 0.28,
    focus: 'bottom',
  },
  {
    id: 'lake-dusk',
    kind: 'photo',
    category: 'water',
    title: 'Lone tree, violet lake',
    src: '1494500764479-0c8f2919a3d8',
    tone: '#6a5a99',
    overlay: 0.26,
    focus: 'bottom',
  },
  {
    id: 'sunset-surf',
    kind: 'photo',
    category: 'water',
    title: 'Pink dusk on the surf',
    src: '1475924156734-496f6cac6ec1',
    tone: '#4a5f8a',
    overlay: 0.26,
    focus: 'bottom',
  },
  {
    id: 'deep-swell',
    kind: 'photo',
    category: 'water',
    title: 'Deep swell',
    src: '1518837695005-2083093ee35b',
    tone: '#3e5d68',
    overlay: 0.26,
    focus: 'center',
  },
  {
    id: 'aurora-green',
    kind: 'photo',
    category: 'sky',
    title: 'Green aurora',
    // Photo by Oskar Kadaksoo, 4K (3840 px wide).
    src: '1742993493624-ac0f22810eb6',
    tone: '#10240f',
    overlay: 0.1,
    focus: 'center',
  },
  {
    id: 'aurora-teal',
    kind: 'photo',
    category: 'sky',
    title: 'Teal aurora',
    // Photo by Condor Wei, 4K (3840 px wide).
    src: '1628818144466-856f7d477125',
    tone: '#14303f',
    overlay: 0.12,
    focus: 'center',
  },
  {
    id: 'nebula-red',
    kind: 'photo',
    category: 'sky',
    title: 'Red nebula',
    // Photo by Evgeni Tcherkasski, 4K (3840 px wide).
    src: '1783327898796-aaa7a3a10b2d',
    tone: '#1f1214',
    overlay: 0.2,
    focus: 'center',
  },
  {
    id: 'ripple-colour',
    kind: 'photo',
    category: 'abstract',
    title: 'Ripple colour',
    src: '1618005182384-a83a8bd57fbe',
    tone: '#5a3fb0',
    overlay: 0.32,
    focus: 'center',
  },
  {
    id: 'violet-haze',
    kind: 'photo',
    category: 'abstract',
    title: 'Violet haze',
    src: '1557682250-33bd709cbe85',
    tone: '#6a2fa0',
    overlay: 0.2,
    focus: 'center',
  },
  {
    id: 'city-dusk',
    kind: 'photo',
    category: 'city',
    title: 'Skyline at dusk',
    src: '1514565131-fce0801e5785',
    tone: '#4a6a9a',
    overlay: 0.42,
    focus: 'center',
  },
  { id: 'stone', kind: 'paper', title: 'Stone', tone: '#d9d8d2', ink: 'dark' },
  { id: 'sage', kind: 'paper', title: 'Sage', tone: '#b9c2b0', ink: 'dark' },
  { id: 'pine', kind: 'paper', title: 'Pine', tone: '#2c3a33', ink: 'light' },
  { id: 'night', kind: 'paper', title: 'Night', tone: '#1a1d1f', ink: 'light' },
]

export { DEFAULT_BACKGROUND_ID } from '@stilltab/core'
