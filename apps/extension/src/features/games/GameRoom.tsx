import { useEffect, useState, type ComponentType } from 'react'
import { ArrowLeft, Bomb, Grid2x2, Hash, LayoutGrid, Spline, X } from 'lucide-react'
import { IconButton } from '@stilltab/ui'
import { Game2048 } from './Game2048'
import { SnakeGame } from './SnakeGame'
import { MinesGame } from './MinesGame'
import { TicTacToe } from './TicTacToe'
import { MemoryGame } from './MemoryGame'
import { bestScore } from './best'

type Game = {
  id: string
  name: string
  blurb: string
  icon: ComponentType<{ size?: number }>
  Component: ComponentType
  best?: (v: number) => string
}

const GAMES: Game[] = [
  { id: '2048', name: '2048', blurb: 'Slide and merge to 2048', icon: Grid2x2, Component: Game2048, best: (v) => `Best ${v}` },
  { id: 'snake', name: 'Snake', blurb: 'Eat, grow, don’t bite yourself', icon: Spline, Component: SnakeGame, best: (v) => `Best ${v}` },
  {
    id: 'mines',
    name: 'Minesweeper',
    blurb: 'Clear the field, flag the mines',
    icon: Bomb,
    Component: MinesGame,
    best: (v) => `Best ${v}s`,
  },
  {
    id: 'memory',
    name: 'Memory',
    blurb: 'Find the matching pairs',
    icon: LayoutGrid,
    Component: MemoryGame,
    best: (v) => `Best ${v} moves`,
  },
  { id: 'ttt', name: 'Tic-tac-toe', blurb: 'Three in a row against Stilltab', icon: Hash, Component: TicTacToe },
]

/** A full-screen room of small games. Everything runs offline; best scores stay on this device. */
export function GameRoom({ onClose }: { onClose: () => void }) {
  const [playing, setPlaying] = useState<Game | null>(null)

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

  return (
    <div
      role="dialog"
      aria-modal
      aria-label="Game room"
      className="st-anim-fade fixed inset-0 z-50 overflow-y-auto bg-[color-mix(in_oklab,var(--st-surface-strong)_97%,black)] backdrop-blur-2xl"
    >
      <div className="mx-auto grid max-w-5xl gap-8 px-6 py-8">
        <header className="flex items-center gap-3">
          {playing && (
            <IconButton label="All games" onClick={() => setPlaying(null)}>
              <ArrowLeft size={18} />
            </IconButton>
          )}
          <h1 className="font-display text-3xl text-fg">{playing ? playing.name : 'Game room'}</h1>
          <span className="text-sm text-fg-subtle">{playing ? playing.blurb : 'Offline games for a short break'}</span>
          <IconButton label="Close games" onClick={onClose} className="ml-auto">
            <X size={18} />
          </IconButton>
        </header>
        {playing ? (
          <playing.Component />
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-4">
            {GAMES.map((g) => {
              const b = bestScore(g.id)
              return (
                <li key={g.id}>
                  <button
                    type="button"
                    onClick={() => setPlaying(g)}
                    className="group grid w-full gap-3 rounded-[20px] bg-surface-sunken p-5 text-left transition-[background-color,transform] duration-200 hover:-translate-y-1 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <span className="grid size-14 place-items-center rounded-[16px] bg-accent/20 text-accent transition-transform group-hover:scale-105">
                      <g.icon size={28} />
                    </span>
                    <span className="grid gap-0.5">
                      <span className="text-lg font-semibold text-fg">{g.name}</span>
                      <span className="text-sm text-fg-muted">{g.blurb}</span>
                      <span className="h-4 text-xs text-fg-subtle">{b !== undefined && g.best ? g.best(b) : ''}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
