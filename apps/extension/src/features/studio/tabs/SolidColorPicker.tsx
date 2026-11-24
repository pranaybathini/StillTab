import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { hexToHsv, hsvToHex, normalizeHex, parseSolidId, solidId, type Hsv } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'

const FALLBACK = '#2c3a33'
const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/** Drag surface shared by the square and the hue bar: reports 0-1 positions, handles pointer capture. */
function useDrag(onMove: (x: number, y: number) => void) {
  const ref = useRef<HTMLDivElement>(null)
  const report = (e: PointerEvent) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r || !r.width || !r.height) return
    onMove(clamp01((e.clientX - r.left) / r.width), clamp01((e.clientY - r.top) / r.height))
  }
  return {
    ref,
    onPointerDown: (e: PointerEvent) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      report(e)
    },
    onPointerMove: (e: PointerEvent) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) report(e)
    },
  }
}

/** Pick any plain colour with an in-app picker (square + hue + hex). Applies live; stored as `solid:#hex`. */
export function SolidColorPicker() {
  const backgroundId = useWorkspace((s) => s.backgroundId)
  const set = useWorkspace((s) => s.set)
  const current = parseSolidId(backgroundId)
  const [open, setOpen] = useState(false)
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(current ?? FALLBACK)!)
  const [text, setText] = useState(current ?? FALLBACK)
  const hex = hsvToHex(hsv)

  // Follow outside changes (picking a curated swatch, undo) without fighting local edits.
  useEffect(() => {
    if (current && current !== hsvToHex(hsv)) {
      const next = hexToHsv(current)!
      setHsv((h) => (next.s === 0 || next.v === 0 ? { ...next, h: h.h } : next))
      setText(current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])

  const commit = (next: Hsv, keepText = false) => {
    setHsv(next)
    const h = hsvToHex(next)
    if (!keepText) setText(h)
    const id = solidId(h)
    if (id) set('backgroundId', id)
  }

  const square = useDrag((x, y) => commit({ ...hsv, s: x, v: 1 - y }))
  const hue = useDrag((x) => commit({ ...hsv, h: x * 360 }))

  const nudge = (e: KeyboardEvent, apply: (step: number, dir: 1 | -1, axis: 'x' | 'y') => void) => {
    const step = e.shiftKey ? 10 : 1
    const map: Record<string, ['x' | 'y', 1 | -1]> = { ArrowRight: ['x', 1], ArrowLeft: ['x', -1], ArrowUp: ['y', 1], ArrowDown: ['y', -1] }
    const m = map[e.key]
    if (!m) return
    e.preventDefault()
    apply(step, m[1], m[0])
  }

  const valid = normalizeHex(text) !== null
  const selected = current !== null

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="st-colour-panel"
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center gap-3 rounded-control bg-surface-sunken px-2 pr-3 text-left text-sm text-fg transition-colors duration-150 hover:bg-surface-hover"
      >
        <span
          aria-hidden
          className={cn(
            'size-7 rounded-[9px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.14)]',
            selected ? 'ring-2 ring-accent ring-offset-2 ring-offset-transparent' : 'opacity-60',
          )}
          style={{ backgroundColor: hex }}
        />
        <span className="flex-1">Your own colour</span>
        <span className="font-mono text-xs text-fg-muted">{selected ? hex : `last used ${hex}`}</span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          aria-hidden
          className={cn('text-fg-subtle transition-transform duration-200', open && 'rotate-180')}
        >
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          id="st-colour-panel"
          className="st-anim-rise flex flex-col gap-3 rounded-tile border border-line bg-surface-sunken p-3 shadow-soft"
        >
          <div
            {...square}
            role="slider"
            tabIndex={0}
            aria-label="Saturation and brightness"
            aria-valuetext={`Saturation ${Math.round(hsv.s * 100)} percent, brightness ${Math.round(hsv.v * 100)} percent`}
            aria-valuenow={Math.round(hsv.s * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            onKeyDown={(e) =>
              nudge(e, (step, dir, axis) =>
                commit(
                  axis === 'x' ? { ...hsv, s: clamp01(hsv.s + (dir * step) / 100) } : { ...hsv, v: clamp01(hsv.v + (dir * step) / 100) },
                ),
              )
            }
            className="relative h-40 w-full cursor-crosshair touch-none select-none rounded-[14px] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            style={{
              backgroundColor: `hsl(${hsv.h} 100% 50%)`,
              backgroundImage: 'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)',
              boxShadow: 'inset 0 0 0 1px rgb(0 0 0 / 0.12)',
            }}
          >
            <span
              aria-hidden
              className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.3),0_3px_10px_rgb(0_0_0/0.35)]"
              style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, backgroundColor: hex }}
            />
          </div>

          <div
            {...hue}
            role="slider"
            tabIndex={0}
            aria-label="Hue"
            aria-valuemin={0}
            aria-valuemax={360}
            aria-valuenow={Math.round(hsv.h)}
            onKeyDown={(e) => nudge(e, (step, dir) => commit({ ...hsv, h: (hsv.h + dir * step * 2 + 360) % 360 }))}
            className="relative h-3.5 w-full cursor-pointer touch-none select-none rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            style={{
              backgroundImage: 'linear-gradient(to right,#f00,#ff0 17%,#0f0 33%,#0ff 50%,#00f 67%,#f0f 83%,#f00)',
              boxShadow: 'inset 0 0 0 1px rgb(0 0 0 / 0.12)',
            }}
          >
            <span
              aria-hidden
              className="pointer-events-none absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.3),0_3px_10px_rgb(0_0_0/0.35)]"
              style={{ left: `${(hsv.h / 360) * 100}%`, backgroundColor: `hsl(${hsv.h} 100% 50%)` }}
            />
          </div>

          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className="size-10 shrink-0 rounded-[12px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.14)]"
              style={{ backgroundColor: hex }}
            />
            <input
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                const h = hexToHsv(e.target.value)
                if (h) commit({ ...h, h: h.s === 0 || h.v === 0 ? hsv.h : h.h }, true)
              }}
              onBlur={() => setText(hex)}
              aria-label="Colour as hex"
              aria-invalid={!valid}
              spellCheck={false}
              maxLength={7}
              placeholder="#2c3a33"
              className={cn(
                'h-10 w-28 rounded-field border border-line bg-surface-strong px-3 font-mono text-sm text-fg outline-none focus-visible:border-accent',
                !valid && 'border-danger text-danger',
              )}
            />
            <p className="text-xs text-fg-subtle">
              {!valid ? 'Use a hex like #2c3a33.' : selected ? 'Arrow keys fine-tune.' : 'Last colour you made. Adjust it to use it.'}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
