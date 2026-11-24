import { BACKGROUNDS, CUSTOM_VIDEO_BACKGROUND, DAILY_BACKGROUND, DEFAULT_BACKGROUND_ID, type Background } from '@/data/backgrounds'
import { inkFor, parseSolidId } from '@stilltab/core'
import { usePrefersDark } from '@stilltab/ui'
import { useWorkspace } from './store'

export const useBackground = (): Background => {
  const id = useWorkspace((s) => s.backgroundId)
  const solid = parseSolidId(id)
  if (solid) return { id, kind: 'paper', title: 'Your colour', tone: solid, ink: inkFor(solid) }
  if (id === 'customVideo') return CUSTOM_VIDEO_BACKGROUND
  if (id === 'daily') return DAILY_BACKGROUND
  if (id === 'custom') return { id: 'custom', kind: 'custom', title: 'Your photo', tone: '#2a2d2b' }
  return BACKGROUNDS.find((b) => b.id === id) ?? BACKGROUNDS.find((b) => b.id === DEFAULT_BACKGROUND_ID)!
}

/** Ink colour for text placed directly on the background. */
export const useCanvasInk = (): 'light' | 'dark' => {
  const bg = useBackground()
  return bg.kind === 'paper' ? bg.ink : 'light'
}

export const useResolvedAppearance = (): 'light' | 'dark' => {
  const appearance = useWorkspace((s) => s.appearance)
  const prefersDark = usePrefersDark()
  if (appearance === 'auto') return prefersDark ? 'dark' : 'light'
  return appearance
}
