import type { ReactNode } from 'react'

/** Wraps the widget canvas. It is one of the two layers animated by `withScreenTransition` when the screen changes. */
export function ScreenSlide({ children }: { children: ReactNode }) {
  return (
    <div id="st-screen-canvas" className="pointer-events-none absolute inset-0 z-20">
      {children}
    </div>
  )
}
