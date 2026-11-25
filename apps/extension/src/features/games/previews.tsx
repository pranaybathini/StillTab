import { useMemo } from 'react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { loadDay, today } from './daily'

/**
 * Small, real renders of each game's board for the room's tiles: the actual daily puzzle, a real scrambled board
 * from a fixed seed. Nothing here is interactive; it only shows what the game looks like.
 */

export function SudokuPreview() {
  const { puzzle } = useMemo(() => games.sudoku.generate(games.dailyRand(today(), 'sudoku'), 'medium'), [])
  const saved = loadDay<{ grid: number[] }>('sudoku')?.grid
  const grid = saved?.length === 81 ? saved : puzzle
  return (
    <div aria-hidden className="grid aspect-square w-full grid-cols-9 overflow-hidden rounded-[12px] bg-black/25 p-0.5">
      {grid.map((v, i) => (
        <span
          key={i}
          className={cn(
            'grid place-items-center text-[10px] tabular-nums sm:text-xs',
            i % 9 === 2 || i % 9 === 5 ? 'border-r border-r-fg/25' : '',
            Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5 ? 'border-b border-b-fg/25' : '',
            puzzle[i] ? 'text-fg/80' : 'text-accent',
          )}
        >
          {v || ''}
        </span>
      ))}
    </div>
  )
}

const WORD_TILE = { hit: 'bg-accent', near: 'bg-[#d6b05a]', miss: 'bg-fg/25' } as const
export function WordPreview() {
  const answer = useMemo(() => games.wordguess.pick(games.dailyRand(today(), 'word')), [])
  const guesses = loadDay<string[]>('word') ?? []
  return (
    <div aria-hidden className="grid w-full gap-1">
      {Array.from({ length: games.wordguess.TRIES }, (_, r) => {
        const marks = guesses[r] ? games.wordguess.mark(guesses[r], answer) : null
        return (
          <div key={r} className="grid grid-cols-5 gap-1">
            {Array.from({ length: 5 }, (_, c) => (
              <span key={c} className={cn('aspect-square rounded-[5px]', marks ? WORD_TILE[marks[c]] : 'bg-fg/[0.08]')} />
            ))}
          </div>
        )
      })}
    </div>
  )
}

const seeded = () => games.mulberry32(7)

export function LightsPreview() {
  const b = useMemo(() => games.lights.scramble(5, seeded()), [])
  return (
    <div aria-hidden className="grid w-24 grid-cols-5 gap-1">
      {b.map((on, i) => (
        <span
          key={i}
          className={cn(
            'aspect-square rounded-[4px]',
            on ? 'bg-accent shadow-[0_0_8px_color-mix(in_oklab,var(--st-accent)_60%,transparent)]' : 'bg-fg/10',
          )}
        />
      ))}
    </div>
  )
}

export function SlidePreview() {
  const b = useMemo(() => games.slide.shuffled(3, seeded()), [])
  return (
    <div aria-hidden className="grid w-24 grid-cols-3 gap-1">
      {b.map((v, i) => (
        <span
          key={i}
          className={cn('grid aspect-square place-items-center rounded-[5px] text-xs font-semibold', v ? 'bg-fg/15 text-fg' : '')}
        >
          {v || ''}
        </span>
      ))}
    </div>
  )
}

export function G2048Preview() {
  const b = useMemo(() => {
    const r = seeded()
    let x = games.g2048.start(r)
    for (const d of ['left', 'down', 'left', 'down', 'right', 'down', 'left', 'down', 'left'] as const) {
      const m = games.g2048.move(x, d)
      if (m.moved) x = games.g2048.spawn(m.board, r)
    }
    return x
  }, [])
  return (
    <div aria-hidden className="grid w-24 grid-cols-4 gap-1">
      {b.map((v, i) => (
        <span
          key={i}
          className="grid aspect-square place-items-center rounded-[4px] text-[9px] font-semibold text-fg"
          style={{
            background: v
              ? `color-mix(in oklab, var(--st-accent) ${10 + Math.log2(v) * 9}%, var(--st-surface-sunken))`
              : 'color-mix(in oklab, var(--st-fg) 6%, transparent)',
          }}
        >
          {v || ''}
        </span>
      ))}
    </div>
  )
}

export function ConnectPreview() {
  const b = useMemo(() => {
    let x = games.connect4.empty()
    for (const [c, w] of [
      [3, 1],
      [3, 2],
      [4, 1],
      [2, 2],
      [4, 1],
      [5, 2],
      [2, 1],
      [4, 2],
    ] as const)
      x = games.connect4.drop(x, c, w) ?? x
    return x
  }, [])
  return (
    <div aria-hidden className="grid w-28 grid-cols-7 gap-0.5">
      {b.map((v, i) => (
        <span key={i} className={cn('aspect-square rounded-full', v === 1 ? 'bg-accent' : v === 2 ? 'bg-[#e8dcc3]' : 'bg-fg/10')} />
      ))}
    </div>
  )
}
