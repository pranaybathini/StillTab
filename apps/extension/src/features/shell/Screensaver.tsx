import { useEffect, useRef, useState } from 'react'
import { driftPosition, formatDuration } from '@stilltab/core'
import { useNow, useReducedMotion } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { AnalogClock } from '@/features/home/AnalogClock'
import { Quote } from '@/features/home/Quote'
import { useFocusRemaining } from '@/features/widgets/focus/useFocusRemaining'

/** How often the clock moves; each step glides, so it drifts slowly rather than jumping. */
const STEP_MS = 10_000

/**
 * The screensaver: the photo dimmed, with a large clock that drifts slowly around the screen
 * (so no pixel stays lit) and, while a focus session runs, its remaining time.
 */
export function Screensaver() {
  const hour12 = useWorkspace((s) => s.hour12)
  const face = useWorkspace((s) => s.clockFace)
  const quoteMode = useWorkspace((s) => s.quoteMode)
  const showQuote = useWorkspace((s) => s.showQuote)
  const showAuthor = useWorkspace((s) => s.showAuthor)
  const running = useWorkspace((s) => s.focus.status !== 'idle')
  const remaining = useFocusRemaining()
  const now = useNow(1000)
  const reduced = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const start = useRef(Date.now())
  const [pos, setPos] = useState(() => driftPosition(0))

  useEffect(() => {
    const id = window.setInterval(() => setPos(driftPosition(Date.now() - start.current)), STEP_MS)
    return () => window.clearInterval(id)
  }, [])

  const time = now.toLocaleTimeString(undefined, { hour: hour12 ? 'numeric' : '2-digit', minute: '2-digit', hour12 })
  return (
    <div
      role="presentation"
      data-screensaver
      // Always its own dark room: light ink and a deep scrim, whatever the theme or background (a light colour under a
      // thin scrim turns to grey mud with dark text), plus a soft vignette so the middle stays the calmest part.
      data-ink="light"
      className="st-anim-fade fixed inset-0 z-50 cursor-none overflow-hidden bg-black/40 backdrop-blur-[3px]"
      aria-label="Screensaver. Press any key or move the pointer to return."
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgb(0_0_0/0.35)_100%)]"
      />
      {/* The drift area is inset, so the clock never touches an edge. */}
      <div className="absolute inset-[7vmin]">
        <div
          ref={box}
          className="st-canvas-text absolute w-max max-w-full text-center text-canvas"
          style={{
            left: `${pos.fx * 100}%`,
            top: `${pos.fy * 100}%`,
            transform: `translate(-${pos.fx * 100}%, -${pos.fy * 100}%)`,
            transition: reduced ? 'none' : `left ${STEP_MS}ms linear, top ${STEP_MS}ms linear, transform ${STEP_MS}ms linear`,
          }}
        >
          <p className="mb-4 text-[clamp(0.95rem,1.6vw,1.35rem)] font-medium tracking-[0.14em] text-canvas-muted uppercase">
            {now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          {face === 'analog' ? (
            <div className="my-8 scale-125">
              <AnalogClock now={now} />
            </div>
          ) : (
            <div className="st-clock text-[clamp(5rem,18vw,14rem)] leading-none tabular-nums">{time}</div>
          )}
          {showQuote && quoteMode !== 'off' && (
            <Quote mode={quoteMode} author={showAuthor} className="mx-auto mt-10 max-w-[32rem] opacity-80 [&_button]:hidden" />
          )}
          {running && (
            <div className="mt-4 text-[clamp(1.25rem,3vw,2.5rem)] text-canvas-muted tabular-nums">
              {formatDuration(remaining)} <span className="sr-only">remaining in focus session</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
