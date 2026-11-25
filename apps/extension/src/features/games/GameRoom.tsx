import { ProBadge } from '@/features/account/ProBadge'
import { isProOnly } from '@stilltab/core'
import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bomb,
  Check,
  CircleDot,
  Dices,
  Flame,
  Grid2x2,
  Grid3x3,
  Hash,
  LayoutGrid,
  Lightbulb,
  Rows3,
  Spline,
  Type,
  X,
} from 'lucide-react'
import { cn, IconButton } from '@stilltab/ui'
import { Game2048 } from './Game2048'
import { SnakeGame } from './SnakeGame'
import { MinesGame } from './MinesGame'
import { TicTacToe } from './TicTacToe'
import { MemoryGame } from './MemoryGame'
import { SudokuGame } from './SudokuGame'
import { WordGame } from './WordGame'
import { ConnectFour } from './ConnectFour'
import { LightsOut } from './LightsOut'
import { SlidePuzzle } from './SlidePuzzle'
import { bestScore } from './best'
import { dailyDone, streak } from './daily'
import { ConnectPreview, G2048Preview, LightsPreview, SlidePreview, SudokuPreview, WordPreview } from './previews'

type Kind = 'Puzzles' | 'Arcade' | 'Versus'
type Game = {
  id: string
  name: string
  blurb: string
  icon: ComponentType<{ size?: number; strokeWidth?: number }>
  Component: ComponentType<{ daily?: boolean }>
  kind: Kind
  /** A real render of the board, shown on the big tiles. */
  Preview?: ComponentType
  best?: [key: string, show: (v: number) => string]
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

const GAMES: Game[] = [
  {
    id: 'sudoku',
    name: 'Sudoku',
    blurb: 'One answer, no guessing',
    icon: Grid3x3,
    Component: SudokuGame,
    kind: 'Puzzles',
    best: ['sudoku-medium', (v) => `Best ${mmss(v)}`],
  },
  {
    id: 'word',
    name: 'Five letters',
    blurb: 'Find the word in six tries',
    icon: Type,
    Component: WordGame,
    kind: 'Puzzles',
    best: ['word', (v) => `Best in ${v}`],
  },
  {
    id: '2048',
    name: '2048',
    blurb: 'Slide and merge to 2048',
    icon: Grid2x2,
    Component: Game2048,
    kind: 'Arcade',
    Preview: G2048Preview,
    best: ['2048', (v) => `Best ${v}`],
  },
  {
    id: 'lights',
    name: 'Lights out',
    blurb: 'Switch every light off',
    icon: Lightbulb,
    Component: LightsOut,
    kind: 'Puzzles',
    Preview: LightsPreview,
    best: ['lights', (v) => `Best ${v} moves`],
  },
  {
    id: 'c4',
    name: 'Four in a row',
    blurb: 'Out-think Stilltab',
    icon: CircleDot,
    Component: ConnectFour,
    kind: 'Versus',
    Preview: ConnectPreview,
  },
  {
    id: 'slide',
    name: 'Slide',
    blurb: 'Put the numbers in order',
    icon: Rows3,
    Component: SlidePuzzle,
    kind: 'Puzzles',
    Preview: SlidePreview,
    best: ['slide-3', (v) => `Best ${v} moves`],
  },
  {
    id: 'snake',
    name: 'Snake',
    blurb: 'Eat, grow, keep moving',
    icon: Spline,
    Component: SnakeGame,
    kind: 'Arcade',
    best: ['snake', (v) => `Best ${v}`],
  },
  {
    id: 'mines',
    name: 'Minesweeper',
    blurb: 'Clear the field',
    icon: Bomb,
    Component: MinesGame,
    kind: 'Puzzles',
    best: ['mines', (v) => `Best ${v}s`],
  },
  {
    id: 'memory',
    name: 'Memory',
    blurb: 'Find the pairs',
    icon: LayoutGrid,
    Component: MemoryGame,
    kind: 'Puzzles',
    best: ['memory', (v) => `Best ${v} moves`],
  },
  { id: 'ttt', name: 'Tic-tac-toe', blurb: 'Three in a row', icon: Hash, Component: TicTacToe, kind: 'Versus' },
]
const byId = (id: string) => GAMES.find((g) => g.id === id) as Game
const FILTERS = ['All', 'Puzzles', 'Arcade', 'Versus'] as const
type Filter = (typeof FILTERS)[number]

/** A full-screen room of small games. Everything runs offline; scores and daily progress stay on this device. */
export function GameRoom({ onClose }: { onClose: () => void }) {
  const [playing, setPlaying] = useState<{ game: Game; daily: boolean } | null>(null)
  const [filter, setFilter] = useState<Filter>('All')
  // Read again whenever a game is closed, so a finished daily shows straight away.
  const run = playing ? 0 : streak()
  const list = GAMES.filter((g) => filter === 'All' || g.kind === filter)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      if (playing) setPlaying(null)
      else onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing, onClose])

  const play = (game: Game, daily = false) => setPlaying({ game, daily })

  return (
    <div
      role="dialog"
      aria-modal
      aria-label="Game room"
      className="st-anim-fade fixed inset-0 z-50 overflow-y-auto bg-[color-mix(in_oklab,var(--st-surface-strong)_88%,transparent)] backdrop-blur-2xl"
    >
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-6 sm:px-8 sm:py-8">
        <header className="flex flex-wrap items-center gap-3">
          {playing ? (
            <IconButton label="All games" onClick={() => setPlaying(null)}>
              <ArrowLeft size={18} />
            </IconButton>
          ) : null}
          <div className="grid">
            <h1 className="font-display text-3xl leading-tight text-fg sm:text-4xl">{playing ? playing.game.name : 'Game room'}</h1>
            <p className="text-sm text-fg-muted">
              {playing ? playing.game.blurb : 'Short, quiet games for a break. All of them work offline.'}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {!playing && (
              <>
                <span
                  className={cn(
                    'hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm sm:flex',
                    run ? 'bg-[#e8a65a]/15 text-[#f0c08a]' : 'bg-surface-sunken text-fg-subtle',
                  )}
                >
                  <Flame size={15} aria-hidden />
                  {run ? `${run} day${run === 1 ? '' : 's'}` : 'No streak yet'}
                </span>
                <button
                  type="button"
                  onClick={() => play(GAMES[Math.floor(Math.random() * GAMES.length)])}
                  className="flex items-center gap-2 rounded-full bg-surface-sunken px-4 py-2 text-sm text-fg transition-[background-color,transform] hover:bg-surface-hover active:scale-[0.98]"
                >
                  <Dices size={16} aria-hidden /> Surprise me
                </button>
              </>
            )}
            <IconButton label="Close games" onClick={onClose}>
              <X size={18} />
            </IconButton>
          </div>
        </header>

        {playing ? (
          <div className="st-anim-fade rounded-[28px] bg-black/15 px-3 py-6 shadow-[inset_0_1px_0_rgb(255_255_255/0.05)] sm:px-6 sm:py-8">
            <playing.game.Component key={playing.game.id + playing.daily} daily={playing.daily} />
          </div>
        ) : (
          <>
            <section aria-label="Today's puzzles" className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
              <DailyCard
                title="Daily Sudoku"
                note={dailyDone('sudoku') ? 'Solved today. You can play it again.' : 'The same puzzle for everyone today.'}
                done={dailyDone('sudoku')}
                onPlay={() => play(byId('sudoku'), true)}
                preview={
                  <div className="w-40 sm:w-48">
                    <SudokuPreview />
                  </div>
                }
              />
              <DailyCard
                title="Daily word"
                note={dailyDone('word') ? 'Found today. Come back tomorrow.' : 'Five letters, six tries, one word for everyone.'}
                done={dailyDone('word')}
                onPlay={() => play(byId('word'), true)}
                preview={
                  <div className="w-28 sm:w-32">
                    <WordPreview />
                  </div>
                }
              />
            </section>

            <section aria-label="All games" className="grid gap-4">
              <div role="tablist" aria-label="Filter games" className="flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    role="tab"
                    aria-selected={filter === f}
                    onClick={() => setFilter(f)}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-sm transition-colors',
                      filter === f ? 'bg-fg text-surface-strong' : 'bg-surface-sunken text-fg-muted hover:text-fg',
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {list.map((g, i) => (
                  <GameTile key={g.id} game={g} wide={filter === 'All' && !!g.Preview && i < 6} onPlay={() => play(g)} />
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  )
}

function DailyCard({
  title,
  note,
  done,
  onPlay,
  preview,
}: {
  title: string
  note: string
  done: boolean
  onPlay: () => void
  preview: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onPlay}
      className="group relative flex min-h-48 items-center justify-between gap-6 overflow-hidden rounded-[24px] p-6 text-left shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--st-accent)_28%,transparent)] transition-transform duration-300 ease-calm hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-accent"
      style={{
        background:
          'radial-gradient(120% 140% at 0% 0%, color-mix(in oklab, var(--st-accent) 26%, transparent), transparent 60%), color-mix(in oklab, var(--st-surface-sunken) 80%, transparent)',
      }}
    >
      <span className="grid content-between gap-6 self-stretch">
        <span className="grid gap-1.5">
          <span className="flex items-center gap-2 font-display text-2xl text-fg">
            {title}
            {done && <Check size={18} aria-label="Done today" className="text-accent" />}
          </span>
          <span className="max-w-[26ch] text-sm text-fg-muted">{note}</span>
        </span>
        <span className="flex items-center gap-2 text-sm font-medium text-accent">
          {done ? 'Play again' : 'Play'}
          <ArrowRight size={15} aria-hidden className="transition-transform group-hover:translate-x-1" />
        </span>
      </span>
      <span className="shrink-0 transition-transform duration-500 ease-calm group-hover:-rotate-2 group-hover:scale-[1.03]">{preview}</span>
    </button>
  )
}

function GameTile({ game: g, wide, onPlay }: { game: Game; wide: boolean; onPlay: () => void }) {
  const b = g.best ? bestScore(g.best[0]) : undefined
  return (
    <li className={cn(wide && 'sm:col-span-2 lg:col-span-2')}>
      <button
        type="button"
        onClick={onPlay}
        className="group flex h-full min-h-36 w-full items-stretch justify-between gap-4 rounded-[22px] bg-surface-sunken/80 p-5 text-left transition-[background-color,transform] duration-300 ease-calm hover:-translate-y-0.5 hover:bg-surface-hover active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className="grid content-between gap-4">
          <span className="grid size-11 place-items-center rounded-[14px] bg-accent/15 text-accent">
            <g.icon size={22} strokeWidth={1.8} />
          </span>
          <span className="grid gap-0.5">
            <span className="flex items-center gap-2 text-lg font-semibold text-fg">
              {g.name}
              {isProOnly('game', g.id) && <ProBadge />}
            </span>
            <span className="text-sm text-fg-muted">{g.blurb}</span>
            {b !== undefined && g.best && <span className="pt-1 text-xs text-fg-subtle tabular-nums">{g.best[1](b)}</span>}
          </span>
        </span>
        {wide && g.Preview && (
          <span className="hidden self-center opacity-80 transition-[opacity,transform] duration-500 ease-calm group-hover:scale-105 group-hover:opacity-100 sm:block">
            <g.Preview />
          </span>
        )}
      </button>
    </li>
  )
}
