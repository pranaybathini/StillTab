import { screenIndex } from '@stilltab/core'
import { useWorkspace } from '@/state/store'

/** The two layers that animate when the screen changes: the clock/search column and the widget canvas. The photo, dock and top bar stay put. */
const LAYERS = ['st-screen-main', 'st-screen-canvas']

type VT = { finished: Promise<void> }
type Doc = Document & { startViewTransition?: (cb: () => Promise<void>) => VT }

/** Run a screen change inside a view transition of the chosen kind (slide, fade, zoom). `dir` +1 = to the right. */
export async function withScreenTransition(dir: -1 | 1, change: () => void): Promise<void> {
  const kind = useWorkspace.getState().screenTransition
  const doc = document as Doc
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (kind === 'none' || reduced || !doc.startViewTransition || document.documentElement.dataset.screenMove) return change()
  const html = document.documentElement
  const els = LAYERS.flatMap((id) => {
    const el = document.getElementById(id)
    return el ? [el] : []
  })
  els.forEach((el) => (el.style.viewTransitionName = el.id))
  html.dataset.screenMove = `${kind}-${dir > 0 ? 'next' : 'prev'}`
  const t = doc.startViewTransition(async () => {
    change()
    // Frames are paused until this callback settles, so wait on a timer for React to commit.
    await new Promise<void>((r) => setTimeout(r, 40))
  })
  await t.finished.catch(() => {})
  els.forEach((el) => (el.style.viewTransitionName = ''))
  delete html.dataset.screenMove
}

/** +1 when `id` sits after the active screen, else -1. */
export const directionTo = (id: string): -1 | 1 => {
  const s = useWorkspace.getState()
  return s.screenOrder.indexOf(id) >= screenIndex(s) ? 1 : -1
}
