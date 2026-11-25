import { useEffect, useState, type ComponentType } from 'react'
import {
  ArrowLeft,
  Bomb,
  Check,
  Dices,
  Flame,
  Grid2x2,
  Hash,
  LayoutGrid,
  Lightbulb,
  Rows3,
  Spline,
  Type,
  X,
  CircleDot,
  Grid3x3,
} from 'lucide-react'
import { IconButton } from '@stilltab/ui'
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

type Game = {
  id: string
  name: string
  blurb: string
  icon: ComponentType<{ size?: number }>
  Component: ComponentType<{ daily?: boolean }>
  group: 'Daily' | 'Puzzles' | 'Arcade' | 'Versus'
  /** The score key and how to show it. */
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
    group: 'Puzzles',
    best: ['sudoku-medium', (v) => `Best ${mmss(v)}`],
  },
  {
    id: 'word',
    name: 'Five letters',
    blurb: 'Guess the word in six tries',
    icon: Type,
    Component: WordGame,
    group: 'Puzzles',
    best: ['word', (v) => `Best ${v} tries`],
  },
  {
    id: 'lights',
    name: 'Lights out',
    blurb: 'Switch every light off',
    icon: Lightbulb,
    Component: LightsOut,
    group: 'Puzzles',
    best: ['lights', (v) => `Best ${v} moves`],
  },
  {
    id: 'slide',
    name: 'Slide',
    blurb: 'Put the numbers in order',
    icon: Rows3,
    Component: SlidePuzzle,
    group: 'Puzzles',
    best: ['slide-3', (v) => `Best ${v} moves`],
  },
  {
    id: 'memory',
    name: 'Memory',
    blurb: 'Find the matching pairs',
    icon: LayoutGrid,
    Component: MemoryGame,
    group: 'Puzzles',
    best: ['memory', (v) => `Best ${v} moves`],
  },
  {
    id: 'mines',
    name: 'Minesweeper',
    blurb: 'Clear the field, flag the mines',
    icon: Bomb,
    Component: MinesGame,
    group: 'Puzzles',
    best: ['mines', (v) => `Best ${v}s`],
  },
  {
    id: '2048',
    name: '2048',
    blurb: 'Slide and merge to 2048',
    icon: Grid2x2,
    Component: Game2048,
    group: 'Arcade',
    best: ['2048', (v) => `Best ${v}`],
  },
  {
    id: 'snake',
    name: 'Snake',
    blurb: 'Eat, grow, don’t bite yourself',
    icon: Spline,
    Component: SnakeGame,
    group: 'Arcade',
    best: ['snake', (v) => `Best ${v}`],
  },
  { id: 'c4', name: 'Four in a row', blurb: 'Out-think Stilltab', icon: CircleDot, Component: ConnectFour, group: 'Versus' },
  { id: 'ttt', name: 'Tic-tac-toe', blurb: 'Three in a row against Stilltab', icon: Hash, Component: TicTacToe, group: 'Versus' },
]
const byId = (id: string) => GAMES.find((g) => g.id === id) as Game
const DAILIES = [
  { id: 'sudoku', key: 'sudoku', label: 'Daily Sudoku' },
  { id: 'word', key: 'word', label: 'Daily word' },
]
const GROUPS: Game['group'][] = ['Puzzles', 'Arcade', 'Versus']

/** A full-screen room of small games. Everything runs offline; scores and daily progress stay on this device. */
export function GameRoom({ onClose }: { onClose: () => void }) {
  const [playing, setPlaying] = useState<{ game: Game; daily: boolean } | null>(null)
  const run = streak()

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

  const surprise = () => setPlaying({ game: GAMES[Math.floor(Math.random() * GAMES.length)], daily: false })

  return (
    <div
      role="dialog"
      aria-modal
      aria-label="Game room"
      className="st-anim-fade fixed inset-0 z-50 overflow-y-auto bg-surface-strong/90 backdrop-blur-2xl"
    >
      <div className="mx-auto grid max-w-5xl gap-8 px-6 py-8">
        <header className="flex items-center gap-3">
          {playing && (
            <IconButton label="All games" onClick={() => setPlaying(null)}>
              <ArrowLeft size={18} />
            </IconButton>
          )}
          <h1 className="font-display text-3xl text-fg">{playing ? playing.game.name : 'Game room'}</h1>
          <span className="hidden text-sm text-fg-subtle sm:inline">
            {playing ? playing.game.blurb : 'Quiet games for a short break. All offline.'}
          </span>
          {!playing && (
            <button
              type="button"
              onClick={surprise}
              className="ml-auto flex items-center gap-2 rounded-full bg-surface-sunken px-4 py-2 text-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
            >
              <Dices size={16} aria-hidden /> Surprise me
            </button>
          )}
          <IconButton label="Close games" onClick={onClose} className={playing ? 'ml-auto' : undefined}>
            <X size={18} />
          </IconButton>
        </header>

        {playing ? (
          <playing.game.Component key={playing.game.id + playing.daily} daily={playing.daily} />
        ) : (
          <>
            <section aria-label="Today" className="grid gap-3">
              <div className="flex items-center gap-3">
                <h2 className="text-sm font-medium tracking-wide text-fg-muted uppercase">Today</h2>
                <span className="flex items-center gap-1.5 text-sm text-fg-subtle">
                  <Flame size={14} aria-hidden className={run ? 'text-[#e8a65a]' : undefined} />
                  {run ? `${run}-day streak` : 'Finish a daily to start a streak'}
                </span>
              </div>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {DAILIES.map((d) => {
                  const g = byId(d.id)
                  const done = dailyDone(d.key)
                  return (
                    <li key={d.id}>
                      <button
                        type="button"
                        onClick={() => setPlaying({ game: g, daily: true })}
                        className="group flex w-full items-center gap-4 rounded-[20px] bg-accent/15 p-4 text-left shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--st-accent)_35%,transparent)] transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-accent/25 focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-accent/25 text-accent">
                          <g.icon size={24} />
                        </span>
                        <span className="grid min-w-0">
                          <span className="font-semibold text-fg">{d.label}</span>
                          <span className="text-sm text-fg-muted">
                            {done ? 'Done for today. Play it again' : 'The same puzzle for everyone today'}
                          </span>
                        </span>
                        {done && <Check size={18} aria-label="Done" className="ml-auto shrink-0 text-accent" />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>

            {GROUPS.map((group) => (
              <section key={group} aria-label={group} className="grid gap-3">
                <h2 className="text-sm font-medium tracking-wide text-fg-muted uppercase">{group}</h2>
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))] gap-4">
                  {GAMES.filter((g) => g.group === group).map((g) => {
                    const b = g.best ? bestScore(g.best[0]) : undefined
                    return (
                      <li key={g.id}>
                        <button
                          type="button"
                          onClick={() => setPlaying({ game: g, daily: false })}
                          className="group grid w-full gap-3 rounded-[20px] bg-surface-sunken p-5 text-left transition-[background-color,transform] duration-200 hover:-translate-y-1 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          <span className="grid size-12 place-items-center rounded-[14px] bg-accent/20 text-accent transition-transform group-hover:scale-105">
                            <g.icon size={24} />
                          </span>
                          <span className="grid gap-0.5">
                            <span className="text-lg font-semibold text-fg">{g.name}</span>
                            <span className="text-sm text-fg-muted">{g.blurb}</span>
                            <span className="h-4 text-xs text-fg-subtle">{b !== undefined && g.best ? g.best[1](b) : ''}</span>
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
