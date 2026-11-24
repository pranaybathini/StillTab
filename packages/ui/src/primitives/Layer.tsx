import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'

/**
 * Renders floating UI (dropdowns) inside the themed app root so design
 * tokens still apply, but outside any scrolling or clipping container.
 */
export function Layer({ children }: { children: ReactNode }) {
  const root = document.getElementById('st-root') ?? document.body
  return createPortal(<div data-st-layer>{children}</div>, root)
}
