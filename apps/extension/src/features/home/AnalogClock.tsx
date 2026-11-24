import { useEffect, useRef } from 'react'
import type { AnalogHands, AnalogStyle } from '@stilltab/core'
import { useWorkspace } from '@/state/store'

const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
const NUMBERS = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']

/** Degrees for each hand at a moment, continuous (fractions of the next unit included) so hands glide. */
const angles = (d: Date, smooth: boolean) => {
  const s = d.getSeconds() + (smooth ? d.getMilliseconds() / 1000 : 0)
  const m = d.getMinutes() + d.getSeconds() / 60
  const h = (d.getHours() % 12) + m / 60
  return { s: s * 6, m: m * 6, h: h * 30 }
}

const polar = (i: number, r: number) => {
  const a = (i * 30 * Math.PI) / 180
  return { x: 100 + Math.sin(a) * r, y: 100 - Math.cos(a) * r }
}

const HAND_SHAPES: Record<AnalogHands, { hour: [number, number]; minute: [number, number]; tapered: boolean }> = {
  slim: { hour: [4.5, 52], minute: [2.8, 78], tapered: false },
  bold: { hour: [7.5, 50], minute: [5, 76], tapered: false },
  tapered: { hour: [8, 52], minute: [5.5, 78], tapered: true },
}

const Hand = ({ width, len, tail, tapered }: { width: number; len: number; tail: number; tapered: boolean }) =>
  tapered ? (
    <polygon
      points={`${100 - width / 2},${100 + tail} ${100 - width / 6},${100 - len} ${100 + width / 6},${100 - len} ${100 + width / 2},${100 + tail}`}
      fill="currentColor"
      strokeLinejoin="round"
    />
  ) : (
    <line x1="100" y1={100 + tail} x2="100" y2={100 - len} stroke="currentColor" strokeWidth={width} strokeLinecap="round" />
  )

function Marks({ style }: { style: AnalogStyle }) {
  const items = Array.from({ length: 12 }, (_, i) => i)
  if (style === 'roman' || style === 'classic') {
    const labels = style === 'roman' ? ROMAN : NUMBERS
    return (
      <>
        {style === 'classic' &&
          Array.from({ length: 60 }, (_, i) => (
            <line
              key={i}
              x1="100"
              y1="6"
              x2="100"
              y2={i % 5 === 0 ? 13 : 10}
              stroke="currentColor"
              strokeOpacity={i % 5 === 0 ? 0.9 : 0.4}
              strokeWidth={i % 5 === 0 ? 2 : 1}
              transform={`rotate(${i * 6} 100 100)`}
            />
          ))}
        {items.map((i) => {
          const p = polar(i, style === 'roman' ? 78 : 76)
          return (
            <text
              key={i}
              x={p.x}
              y={p.y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="currentColor"
              fillOpacity={style === 'roman' ? 0.9 : 0.85}
              fontSize={style === 'roman' ? 13 : 15}
              fontFamily={style === 'roman' ? 'var(--st-font-display), Georgia, serif' : 'inherit'}
              fontWeight={style === 'roman' ? 500 : 400}
            >
              {labels[i]}
            </text>
          )
        })}
        {style === 'roman' && <circle cx="100" cy="100" r="95" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />}
      </>
    )
  }
  if (style === 'dots') {
    return (
      <>
        {items.map((i) => {
          const p = polar(i, 88)
          return <circle key={i} cx={p.x} cy={p.y} r={i % 3 === 0 ? 4.5 : 2.4} fill="currentColor" fillOpacity={i % 3 === 0 ? 0.95 : 0.5} />
        })}
      </>
    )
  }
  // minimal: a bare ring with four short ticks
  return (
    <>
      <circle cx="100" cy="100" r="97" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
      {[0, 3, 6, 9].map((i) => (
        <line
          key={i}
          x1="100"
          y1="12"
          x2="100"
          y2="22"
          stroke="currentColor"
          strokeOpacity="0.9"
          strokeWidth="2.5"
          strokeLinecap="round"
          transform={`rotate(${i * 30} 100 100)`}
        />
      ))}
    </>
  )
}

/**
 * A plain SVG clock face that takes its colours from the clock tokens (ink = `currentColor`,
 * seconds hand = accent) and its look from the analog settings. Hands are moved straight on the DOM
 * from an animation frame so the page does not re-render 60 times a second; with reduced motion, or
 * when the sweep is off, the seconds hand ticks once a second.
 */
export function AnalogClock({ now }: { now: Date }) {
  const style = useWorkspace((s) => s.analogStyle)
  const handStyle = useWorkspace((s) => s.analogHands)
  const seconds = useWorkspace((s) => s.analogSeconds)
  const sweep = useWorkspace((s) => s.analogSweep)
  const hour = useRef<SVGGElement>(null)
  const minute = useRef<SVGGElement>(null)
  const second = useRef<SVGGElement>(null)

  useEffect(() => {
    const smooth = sweep && seconds && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const paint = () => {
      const a = angles(new Date(), smooth)
      hour.current?.setAttribute('transform', `rotate(${a.h} 100 100)`)
      minute.current?.setAttribute('transform', `rotate(${a.m} 100 100)`)
      second.current?.setAttribute('transform', `rotate(${a.s} 100 100)`)
    }
    paint()
    if (!smooth) {
      const t = window.setInterval(paint, 1000)
      return () => window.clearInterval(t)
    }
    let raf = 0
    const loop = () => {
      paint()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [sweep, seconds])

  const shape = HAND_SHAPES[handStyle]
  const label = now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 200 200"
      className="st-analog block aspect-square w-[clamp(11rem,17vw,16rem)] drop-shadow-[0_1px_12px_rgb(0_0_0/0.25)]"
      style={{ color: 'var(--st-clock-ink, var(--st-canvas-fg))' }}
    >
      <Marks style={style} />
      <g ref={hour}>
        <Hand width={shape.hour[0]} len={shape.hour[1]} tail={8} tapered={shape.tapered} />
      </g>
      <g ref={minute}>
        <Hand width={shape.minute[0]} len={shape.minute[1]} tail={10} tapered={shape.tapered} />
      </g>
      {seconds && (
        <g ref={second} style={{ color: 'var(--st-canvas-accent)' }}>
          <line x1="100" y1="116" x2="100" y2="24" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
      <circle cx="100" cy="100" r="4.5" fill="currentColor" />
      {seconds && <circle cx="100" cy="100" r="2" style={{ fill: 'var(--st-canvas-accent)' }} />}
    </svg>
  )
}
