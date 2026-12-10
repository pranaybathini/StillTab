import { useEffect, useRef, useState } from 'react'
import { Eraser } from 'lucide-react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { loadDay, saveDay } from '../daily'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'

const { sudoku } = games
type Saved = { grid: number[]; secs: number }

export default function SudokuGame({ difficulty, daily, seed, paused, onFinish }: GameProps) {
  const [game, setGame] = useState<{ puzzle: number[]; solution: number[] } | null>(null)
  const [grid, setGrid] = useState<number[]>([])
  const [sel, setSel] = useState<number | null>(null)
  const [secs, setSecs] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const mistake = useRef(false)

  useEffect(() => {
    // Let the "making a puzzle" state paint first; hard puzzles take a moment.
    const t = window.setTimeout(() => {
      const g = sudoku.generate(games.mulberry32(seed), difficulty)
      const saved = daily ? loadDay<Saved>('sudoku') : undefined
      const resume = saved?.grid?.length === 81 && !sudoku.complete(saved.grid, g.solution) ? saved : undefined
      setGame(g)
      setGrid(resume ? resume.grid : g.puzzle)
      setSecs(resume ? resume.secs : 0)
      ref.current?.focus()
    }, 30)
    return () => window.clearTimeout(t)
  }, [seed, difficulty, daily])

  const done = !!game && sudoku.complete(grid, game.solution)
  const bad = sudoku.conflicts(grid)
  const placed = sudoku.placed(grid)
  if (bad.size) mistake.current = true

  useEffect(() => {
    if (!game || done || paused) return
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000)
    return () => window.clearInterval(t)
  }, [game, done, paused])

  useEffect(() => {
    if (daily && game && !done) saveDay('sudoku', { grid, secs } satisfies Saved)
  }, [grid, secs, daily, game, done])

  useEffect(() => {
    if (!done) return
    const t = window.setTimeout(() => onFinish({ outcome: 'win', score: Math.max(1, secs), seconds: secs, perfect: !mistake.current }), 700)
    return () => window.clearTimeout(t)
  }, [done]) // eslint-disable-line react-hooks/exhaustive-deps

  const put = (v: number) => {
    if (sel === null || !game || game.puzzle[sel] || done || paused) return
    setGrid((g) => g.map((c, i) => (i === sel ? v : c)))
  }
  const same = sel !== null && grid[sel] ? grid[sel] : 0

  return (
    <div className="grid justify-items-center gap-4">
      <Hud stats={[['Left', 81 - grid.filter(Boolean).length]]} />
      <div
        ref={ref}
        tabIndex={0}
        aria-label="Sudoku board. Arrow keys move, digits fill, Backspace clears."
        onKeyDown={(e) => {
          if (/^[1-9]$/.test(e.key)) return put(Number(e.key))
          if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') return put(0)
          const d = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key]
          if (d === undefined) return
          e.preventDefault()
          setSel((s) => {
            const n = (s ?? 40) + d
            return n < 0 || n > 80 || (Math.abs(d) === 1 && Math.floor(n / 9) !== Math.floor((s ?? 40) / 9)) ? s : n
          })
        }}
        className="relative grid w-full max-w-[28rem] grid-cols-9 overflow-hidden rounded-[16px] bg-black/25 p-1 outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {!game && <p className="col-span-9 grid aspect-square place-items-center text-fg-muted">Making a puzzle…</p>}
        {game &&
          grid.map((v, i) => {
            const given = !!game.puzzle[i]
            const peer = sel !== null && (Math.floor(sel / 9) === Math.floor(i / 9) || sel % 9 === i % 9)
            return (
              <button
                key={i}
                type="button"
                aria-label={`Row ${Math.floor(i / 9) + 1}, column ${(i % 9) + 1}${v ? `, ${v}` : ', empty'}`}
                onClick={() => (setSel(i), ref.current?.focus())}
                className={cn(
                  'grid aspect-square place-items-center text-lg tabular-nums transition-colors sm:text-xl',
                  i % 9 === 2 || i % 9 === 5 ? 'border-r-2 border-r-fg/25' : 'border-r border-r-fg/10',
                  Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5 ? 'border-b-2 border-b-fg/25' : 'border-b border-b-fg/10',
                  peer && 'bg-fg/[0.05]',
                  same > 0 && v === same && 'bg-fg/10',
                  sel === i && 'bg-accent/30',
                  bad.has(i) ? 'bg-danger/20 text-danger' : given ? 'font-semibold text-fg' : 'text-accent',
                )}
              >
                {v || ''}
              </button>
            )
          })}
      </div>
      <div className="grid w-full max-w-[28rem] grid-cols-10 gap-1.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            type="button"
            disabled={placed[n] >= 9}
            onClick={() => put(n)}
            className="grid h-11 place-items-center rounded-field bg-surface-sunken text-lg text-fg transition-colors enabled:hover:bg-surface-hover disabled:opacity-30"
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          aria-label="Clear cell"
          onClick={() => put(0)}
          className="grid h-11 place-items-center rounded-field bg-surface-sunken text-fg-muted hover:bg-surface-hover hover:text-fg"
        >
          <Eraser size={16} />
        </button>
      </div>
      <p className="text-sm text-fg-subtle">Repeated numbers turn red. Every puzzle has exactly one answer.</p>
    </div>
  )
}
