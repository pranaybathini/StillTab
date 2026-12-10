import { useEffect, useMemo, useRef, useState } from 'react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { useRng } from './shared/useRng'

const { kakuro } = games

export default function KakuroGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const { puzzle } = useMemo(() => kakuro.make(difficulty, rng), []) // eslint-disable-line react-hooks/exhaustive-deps
  const n = puzzle.n
  const [vals, setVals] = useState<number[]>(() => Array(n * n).fill(0))
  const [sel, setSel] = useState<number | null>(null)
  const [secs, setSecs] = useState(0)
  const ended = useRef(false)
  const won = kakuro.solved(puzzle, vals)
  const bad = difficulty === 'easy' ? kakuro.conflicts(puzzle, vals) : new Set<number>()
  const across = new Map(puzzle.runs.filter((r) => r.across).map((r) => [r.clueAt, r.sum]))
  const down = new Map(puzzle.runs.filter((r) => !r.across).map((r) => [r.clueAt, r.sum]))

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

  const put = (d: number) => sel !== null && !paused && !won && setVals((v) => v.map((x, i) => (i === sel ? d : x)))
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (/^[1-9]$/.test(e.key)) put(Number(e.key))
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') put(0)
      else if (sel !== null && e.key.startsWith('Arrow')) {
        const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key]!
        let k = sel
        for (let g = 0; g < n; g++) {
          k += d
          if (k < 0 || k >= n * n || (Math.abs(d) === 1 && Math.floor(k / n) !== Math.floor(sel / n))) break
          if (puzzle.white[k]) return (e.preventDefault(), setSel(k))
        }
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }) // runs each render so it always sees fresh state; cheap

  return (
    <div className="grid justify-items-center gap-4">
      <Hud stats={[['Filled', `${vals.filter(Boolean).length}/${puzzle.white.filter(Boolean).length}`]]} />
      <div
        role="grid"
        aria-label="Kakuro grid"
        className="grid gap-px rounded-[8px] bg-line p-px"
        style={{ gridTemplateColumns: `repeat(${n}, auto)` }}
      >
        {Array.from({ length: n * n }, (_, i) => {
          if (!puzzle.white[i]) {
            const a = across.get(i)
            const d = down.get(i)
            return (
              <div
                key={i}
                aria-label={a || d ? `Clue${d ? `, down ${d}` : ''}${a ? `, across ${a}` : ''}` : 'Block'}
                className={cn(
                  'relative size-11 overflow-hidden bg-surface-sunken sm:size-12',
                  (a !== undefined || d !== undefined) &&
                    'bg-[linear-gradient(to_top_right,transparent_48%,var(--st-border,#555)_49%,var(--st-border,#555)_51%,transparent_52%)]',
                )}
              >
                {d && <span className="absolute bottom-0.5 left-1 text-[11px] text-fg-muted">{d}</span>}
                {a && <span className="absolute top-0.5 right-1 text-[11px] text-fg-muted">{a}</span>}
              </div>
            )
          }
          return (
            <button
              key={i}
              type="button"
              role="gridcell"
              aria-label={`Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}, ${vals[i] || 'empty'}`}
              onClick={() => setSel(i)}
              className={cn(
                'size-11 bg-surface text-lg font-semibold text-fg tabular-nums outline-none sm:size-12',
                sel === i && 'ring-2 ring-inset ring-accent',
                bad.has(i) && 'bg-danger/25',
              )}
            >
              {vals[i] || ''}
            </button>
          )
        })}
      </div>
      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => put(d)}
            aria-label={d ? `Enter ${d}` : 'Clear cell'}
            className="h-10 w-11 rounded-field bg-surface-sunken text-fg hover:bg-surface-hover"
          >
            {d || '⌫'}
          </button>
        ))}
      </div>
      <p className="text-sm text-fg-subtle">
        {won ? 'Solved!' : 'Fill each run so it adds up to its clue, with no digit repeated. Pick a square, then type 1 to 9.'}
      </p>
    </div>
  )
}
