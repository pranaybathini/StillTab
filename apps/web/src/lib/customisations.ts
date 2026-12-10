import { ANALOG_STYLES, CLOCK_FONTS, CORNER_ACTIONS, MAX_PROFILES, MAX_SCREENS } from '@stilltab/core'

export type Stat = { n: number; label: string; href: string }

/**
 * Counts of what you can change. Where the extension exposes a constant in `@stilltab/core` the number is read from it;
 * the rest (themes, accents, widget looks, layouts, transitions, photos) match the Style, Layout and Photo tabs on 2026-12-10.
 */
export const CUSTOMISATIONS: Stat[] = [
  { n: 5, label: 'themes', href: '/blog/themes' },
  { n: 5, label: 'accent colours', href: '/blog/themes' },
  { n: 4, label: 'widget looks', href: '/blog/widget-looks' },
  { n: CLOCK_FONTS.length, label: 'clock fonts', href: '/blog/clock-and-fonts' },
  { n: ANALOG_STYLES.length, label: 'analogue faces', href: '/blog/clock-and-fonts' },
  { n: 3, label: 'page layouts', href: '/blog/layout-and-dock' },
  { n: CORNER_ACTIONS.length - 1, label: 'hot corner actions', href: '/blog/hot-corners' },
  { n: 4, label: 'screen transitions', href: '/blog/screens' },
  { n: MAX_PROFILES, label: 'profiles', href: '/blog/profiles' },
  { n: MAX_SCREENS, label: 'screens in each profile', href: '/blog/screens' },
]
