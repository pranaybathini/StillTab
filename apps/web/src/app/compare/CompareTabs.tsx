'use client'
import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { MarkCell } from '@/components/MarkCell'
import { COMPETITORS, ROWS, STILLTAB } from '@/lib/competitors'

/** One competitor at a time, side by side with Stilltab. Keyboard: arrow keys move between tabs. */
export function CompareTabs() {
  const [active, setActive] = useState(COMPETITORS[0]!.id)
  const reduce = useReducedMotion()
  const c = COMPETITORS.find((x) => x.id === active)!
  const move = (dir: 1 | -1) => {
    const i = COMPETITORS.findIndex((x) => x.id === active)
    const next = COMPETITORS[(i + dir + COMPETITORS.length) % COMPETITORS.length]!
    setActive(next.id)
    document.getElementById(`tab-${next.id}`)?.focus()
  }
  return (
    <div className="grid gap-8">
      <div role="tablist" aria-label="Compare with" className="flex w-fit max-w-full flex-wrap gap-1 rounded-full bg-surface-2 p-1">
        {COMPETITORS.map((x) => (
          <button
            key={x.id}
            id={`tab-${x.id}`}
            role="tab"
            type="button"
            aria-selected={x.id === active}
            aria-controls={`panel-${x.id}`}
            tabIndex={x.id === active ? 0 : -1}
            onClick={() => setActive(x.id)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') move(1)
              if (e.key === 'ArrowLeft') move(-1)
            }}
            className="relative h-10 rounded-full px-5 text-sm font-medium text-fg-muted transition-colors aria-selected:text-accent-fg"
          >
            {x.id === active && (
              <motion.span
                layoutId="tab-pill"
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 34 }}
                className="absolute inset-0 rounded-full bg-accent"
              />
            )}
            <span className="relative">Stilltab vs {x.name}</span>
          </button>
        ))}
      </div>

      <div id={`panel-${c.id}`} role="tabpanel" aria-labelledby={`tab-${c.id}`} className="grid gap-8 lg:grid-cols-[1fr_1.5fr]">
        <div className="grid content-start gap-5">
          <h2 className="font-display text-3xl">{c.name}</h2>
          <p className="text-fg-muted">{c.summary}</p>
          <p className="text-sm">
            <span className="text-fg-subtle">Price: </span>
            {c.price}
          </p>
          <div className="rounded-3xl bg-surface p-6 ring-1 ring-line">
            <p className="mb-3 text-sm font-medium">Where {c.name} is strong</p>
            <ul className="grid gap-2 text-sm text-fg-muted">
              {c.strengths.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="overflow-x-auto rounded-3xl ring-1 ring-line">
          <table className="w-full min-w-[480px] text-left">
            <thead className="bg-surface text-sm">
              <tr>
                <th scope="col" className="p-4 font-medium text-fg-muted">
                  Feature
                </th>
                <th scope="col" className="p-4 font-semibold text-accent">
                  Stilltab
                </th>
                <th scope="col" className="p-4 font-medium">
                  {c.name}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {ROWS.map((r) => (
                <tr key={r.id}>
                  <th scope="row" className="p-4 font-normal text-fg-muted">
                    {r.label}
                  </th>
                  <td className="bg-accent-soft p-4">
                    <MarkCell mark={STILLTAB[r.id]} />
                  </td>
                  <td className="p-4">
                    <MarkCell mark={c.rows[r.id]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
