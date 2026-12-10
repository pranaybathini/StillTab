import { useEffect, useMemo, useRef, useState } from 'react'
import { Eraser, Square } from 'lucide-react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { Hud, Pill } from './shared/Hud'
import { useRng } from './shared/useRng'

const { nonogram } = games

export default function NonogramGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const { puzzle } = useMemo(() => nonogram.make(difficulty, rng), []) // eslint-disable-line react-hooks/exhaustive-deps
  const n = puzzle.n
  const [cells, setCells] = useState<boolean[]>(() => Array(n * n).fill(false))
  const [marks, setMarks] = useState<boolean[]>(() => Array(n * n).fill(false))
  const [markMode, setMarkMode] = useState(false)
  const [secs, setSecs] = useState(0)
  const ended = useRef(false)
  const won = nonogram.solved(puzzle, cells)
  const { rows, cols } = nonogram.lines(cells, n)
  const showDone = difficulty === 'easy'

  useEffect(() => {
    if (paused || won) return
    const t = window.setInterval(() => setSecs((x) => x + 1), 1000)
    return () => window.clearInterval(t)
  }, [paused, won])
  useEffect(() => {
    if (!won || ended.current) return
    ended.current = true
    const t = window.setTimeout(() => onFinish({ outcome: 'win', score: Math.max(1, secs), seconds: secs }), 700)
    return () => window.clearTimeout(t)
  }, [won]) // eslint-disable-line react-hooks/exhaustive-deps

  const click = (i: number, alt: boolean) => {
    if (paused || won) return
    if (markMode !== alt) setMarks((m) => m.map((v, k) => (k === i ? !v : v)))
    else {
      setCells((c) => c.map((v, k) => (k === i ? !v : v)))
      setMarks((m) => m.map((v, k) => (k === i ? false : v)))
    }
  }
  const big = n > 8
  const cs = big ? 'size-7 sm:size-8' : 'size-9 sm:size-10'
  const wCls = big ? 'w-7 sm:w-8' : 'w-9 sm:w-10'
  const hCls = big ? 'h-7 sm:h-8' : 'h-9 sm:h-10'
  const clueCls = 'flex items-center justify-center gap-0.5 text-xs font-medium tabular-nums'

  return (
    <div className="grid justify-items-center gap-4">
      <Hud stats={[['Size', `${n}×${n}`]]}>
        <Pill pressed={markMode} onClick={() => setMarkMode((m) => !m)}>
          <Square size={14} aria-hidden /> Mark empty
        </Pill>
        <Pill onClick={() => (setCells(Array(n * n).fill(false)), setMarks(Array(n * n).fill(false)))}>
          <Eraser size={14} aria-hidden /> Clear
        </Pill>
      </Hud>
      <div className="grid gap-1" style={{ gridTemplateColumns: 'auto 1fr' }}>
        <div />
        <div className="flex gap-px">
          {puzzle.cols.map((c, i) => (
            <div
              key={i}
              className={cn(
                clueCls,
                'flex-col justify-end pb-1',
                wCls,
                showDone && nonogram.lineDone(cols[i], c) ? 'text-fg-subtle' : 'text-fg',
              )}
            >
              {c.map((v, k) => (
                <span key={k}>{v}</span>
              ))}
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-px">
          {puzzle.rows.map((r, i) => (
            <div
              key={i}
              className={cn(clueCls, 'justify-end pr-2', hCls, showDone && nonogram.lineDone(rows[i], r) ? 'text-fg-subtle' : 'text-fg')}
            >
              {r.map((v, k) => (
                <span key={k}>{v}</span>
              ))}
            </div>
          ))}
        </div>
        <div
          role="grid"
          aria-label="Nonogram grid"
          className="grid gap-px rounded-[8px] bg-line p-px"
          style={{ gridTemplateColumns: `repeat(${n}, auto)` }}
        >
          {cells.map((on, i) => (
            <button
              key={i}
              type="button"
              role="gridcell"
              aria-label={`Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}, ${on ? 'filled' : marks[i] ? 'marked empty' : 'empty'}`}
              onClick={() => click(i, false)}
              onContextMenu={(e) => (e.preventDefault(), click(i, true))}
              className={cn(
                cs,
                'grid place-items-center text-fg-subtle outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent',
                on ? 'bg-accent' : 'bg-surface-sunken hover:bg-surface-hover',
                (i % n) % 5 === 4 && 'mr-px',
              )}
            >
              {marks[i] && !on ? '×' : ''}
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm text-fg-subtle">
        {won ? 'Solved!' : 'Click to fill a square. Right-click, or turn on Mark empty, to cross one out.'}
      </p>
    </div>
  )
}
