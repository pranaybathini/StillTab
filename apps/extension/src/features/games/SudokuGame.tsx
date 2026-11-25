import { useCallback, useEffect, useRef, useState } from 'react'
import { Eraser } from 'lucide-react'
import { games } from '@stilltab/core'
import { cn, Segmented } from '@stilltab/ui'
import { bestScore, offerScore } from './best'
import { dailyDone, loadDay, markDaily, saveDay, today } from './daily'
import { GameBar } from './GameBar'

const { sudoku } = games
type Mode = games.sudoku.Level | 'daily'
type Saved = { grid: number[]; secs: number }

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const make = (mode: Mode) =>
  mode === 'daily' ? sudoku.generate(games.dailyRand(today(), 'sudoku'), 'medium') : sudoku.generate(Math.random, mode)

export function SudokuGame({ daily }: { daily?: boolean }) {
  const [mode, setMode] = useState<Mode>(daily ? 'daily' : 'easy')
  const [game, setGame] = useState<{ puzzle: number[]; solution: number[] } | null>(null)
  const [grid, setGrid] = useState<number[]>([])
  const [sel, setSel] = useState<number | null>(null)
  const [secs, setSecs] = useState(0)
  const ref = useRef<HTMLDivElement>(null)

  const start = useCallback((m: Mode) => {
    setGame(null)
    // Let the "making a puzzle" state paint first; hard puzzles take a moment.
    window.setTimeout(() => {
      const g = make(m)
      const saved = m === 'daily' ? loadDay<Saved>('sudoku') : undefined
      setGame(g)
      setGrid(saved?.grid?.length === 81 ? saved.grid : g.puzzle)
      setSecs(saved?.secs ?? 0)
      setSel(null)
      ref.current?.focus()
    }, 30)
  }, [])
  useEffect(() => start(mode), [mode, start])

  const done = !!game && sudoku.complete(grid, game.solution)
  const bad = sudoku.conflicts(grid)
  const placed = sudoku.placed(grid)

  useEffect(() => {
    if (!game || done) return
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000)
    return () => window.clearInterval(t)
  }, [game, done])

  useEffect(() => {
    if (mode === 'daily' && game && !done) saveDay('sudoku', { grid, secs } satisfies Saved)
  }, [grid, secs, mode, game, done])
  useEffect(() => {
    if (!done) return
    offerScore(`sudoku-${mode === 'daily' ? 'medium' : mode}`, secs, true)
    if (mode === 'daily') markDaily('sudoku')
  }, [done]) // eslint-disable-line react-hooks/exhaustive-deps

  const put = (v: number) => {
    if (sel === null || !game || game.puzzle[sel] || done) return
    setGrid((g) => g.map((c, i) => (i === sel ? v : c)))
  }
  const same = sel !== null && grid[sel] ? grid[sel] : 0
  const best = bestScore(`sudoku-${mode === 'daily' ? 'medium' : mode}`)

  return (
    <div className="grid justify-items-center gap-4">
      <GameBar
        stats={[
          ['Time', fmt(secs)],
          ['Best', best !== undefined ? fmt(best) : '–'],
        ]}
        onNew={() => (mode === 'daily' ? setMode('easy') : start(mode))}
        newLabel={mode === 'daily' ? 'Free play' : 'New puzzle'}
      >
        <div className="w-60">
          <Segmented<Mode>
            label="Difficulty"
            size="sm"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'daily', label: dailyDone('sudoku') ? 'Daily ✓' : 'Daily' },
              { value: 'easy', label: 'Easy' },
              { value: 'medium', label: 'Medium' },
              { value: 'hard', label: 'Hard' },
            ]}
          />
        </div>
      </GameBar>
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
        className="relative grid w-[min(28rem,92vw)] grid-cols-9 overflow-hidden rounded-[16px] bg-black/25 p-1 outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
        {done && (
          <div className="absolute inset-0 grid place-items-center bg-surface-strong/85 text-center">
            <p className="font-display text-2xl text-fg">Solved in {fmt(secs)}</p>
          </div>
        )}
      </div>
      <div className="grid w-[min(28rem,92vw)] grid-cols-10 gap-1.5">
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
      <p className="text-sm text-fg-subtle">
        Repeated numbers turn red. Every puzzle has exactly one answer. The daily puzzle is the same for everyone today.
      </p>
    </div>
  )
}
