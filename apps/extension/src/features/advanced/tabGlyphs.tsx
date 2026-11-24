import type { ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  Anchor,
  Bird,
  BookOpen,
  Camera,
  Cloud,
  Coffee,
  Compass,
  Droplet,
  Feather,
  Flame,
  Flower2,
  Gem,
  Heart,
  House,
  Leaf,
  Moon,
  Mountain,
  Pencil,
  Sparkles,
  Star,
  Sun,
  Target,
  TreePine,
  Zap,
} from 'lucide-react'
import type { TabGlyph, TabTileColor } from '@stilltab/core'

type Icon = ComponentType<{ size?: number; strokeWidth?: number; color?: string; absoluteStrokeWidth?: boolean }>

export const GLYPH_ICONS: Record<TabGlyph, Icon> = {
  leaf: Leaf,
  moon: Moon,
  sun: Sun,
  cloud: Cloud,
  sparkles: Sparkles,
  star: Star,
  heart: Heart,
  coffee: Coffee,
  'book-open': BookOpen,
  feather: Feather,
  flame: Flame,
  mountain: Mountain,
  droplet: Droplet,
  zap: Zap,
  compass: Compass,
  anchor: Anchor,
  flower: Flower2,
  'tree-pine': TreePine,
  pencil: Pencil,
  camera: Camera,
  house: House,
  target: Target,
  bird: Bird,
  gem: Gem,
}

/** Tile fill and the stroke that sits on it; every pair has strong contrast so the glyph reads at 16px. */
export const TILE_COLORS: Record<TabTileColor, { bg: string; fg: string; label: string }> = {
  sage: { bg: '#b5cf8f', fg: '#1a1d1f', label: 'Sage' },
  night: { bg: '#1a1d1f', fg: '#f1f2ee', label: 'Night' },
  sand: { bg: '#e8d9b5', fg: '#2b2418', label: 'Sand' },
  sky: { bg: '#a9c7e8', fg: '#14243a', label: 'Sky' },
  rose: { bg: '#e8b4b8', fg: '#3a1519', label: 'Rose' },
  lilac: { bg: '#c9b8e8', fg: '#25173f', label: 'Lilac' },
}

/** The glyph's lucide SVG, scaled to fit a 64px tile; heavier stroke than the 24px original so it survives 16px. */
export const glyphSvg = (glyph: TabGlyph, color: TabTileColor): string => {
  const Icon = GLYPH_ICONS[glyph]
  const c = TILE_COLORS[color]
  const inner = renderToStaticMarkup(<Icon size={38} strokeWidth={2.6} color={c.fg} />).replace(
    /^<svg[^>]*>/,
    '<svg x="13" y="13" width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="' +
      c.fg +
      '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">',
  )
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="2" y="2" width="60" height="60" rx="16" fill="${c.bg}"/>${inner}</svg>`
}

export const glyphDataUrl = (glyph: TabGlyph, color: TabTileColor): string =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(glyphSvg(glyph, color))}`
