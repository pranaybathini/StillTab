/**
 * Runs a profile switch inside a browser view transition so the whole page (photo, clock, widgets) glides
 * vertically: toward the next profile it moves up, toward the previous it moves down. Falls back to an
 * instant switch where unsupported or when the user prefers reduced motion.
 */
export async function withProfileTransition<T>(dir: -1 | 1, change: () => Promise<T>): Promise<T> {
  const doc = document as Document & { startViewTransition?: (cb: () => Promise<void>) => { finished: Promise<void> } }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!doc.startViewTransition || reduced) return change()
  let result!: T
  const html = document.documentElement
  html.dataset.profileMove = dir > 0 ? 'next' : 'prev'
  const t = doc.startViewTransition(async () => {
    result = await change()
    // Frames are paused while the browser waits for this callback, so wait on a timer (not rAF) for React to commit.
    await new Promise<void>((r) => setTimeout(r, 40))
  })
  await t.finished.catch(() => {})
  delete html.dataset.profileMove
  return result
}
