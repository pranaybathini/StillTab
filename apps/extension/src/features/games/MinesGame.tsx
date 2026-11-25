import { useEffect, useState } from 'react'
import { Bomb, Flag } from 'lucide-react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { bestScore, offerScore } from './best'
import { GameBar } from './GameBar'

const { mines } = games
const W = 10
const H = 10
const COUNT = 14
const NEAR = ['', '#5b9bea', '#4fb06d', '#e0685a', '#9a7be0', '#d08a4a', '#46b5b5', 'currentColor', 'currentColor']

export function MinesGame() {
  const [m, setM] = useState(() => mines.newMines(W, H, COUNT))
  const [flagMode, setFlagMode] = useState(false)
  const [started, setStarted] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const [best, setBest] = useState(() => bestScore('mines'))
  const won = mines.minesWon(m)
  const done = won || m.lost
  const secs = started ? Math.floor(((done ? now : Date.now()) - started) / 1000) : 0

  useEffect(() => {
    if (!started || done) return
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [started, done])
  useEffect(() => {
    if (won && started && offerScore('mines', secs, true)) setBest(secs)
  }, [won]) // eslint-disable-line react-hooks/exhaustive-deps

  const open = (i: number) => {
    if (!started) setStarted(Date.now())
    setNow(Date.now())
    setM((x) => (flagMode ? mines.toggleFlag(x, i) : mines.reveal(x, i, Math.random)))
  }
  const flags = m.cells.filter((c) => c.flag).length

  return (
    <div className="grid justify-items-center gap-4">
      <GameBar
        stats={[
          ['Mines', COUNT - flags],
          ['Time', secs],
          ['Best', best ?? '–'],
        ]}
        onNew={() => (setM(mines.newMines(W, H, COUNT)), setStarted(null))}
      >
        <button
          type="button"
          aria-pressed={flagMode}
          onClick={() => setFlagMode((f) => !f)}
          className={cn(
            'flex h-9 items-center gap-1.5 rounded-full px-3 text-sm',
            flagMode ? 'bg-accent text-accent-fg' : 'bg-surface-sunken text-fg-muted hover:text-fg',
          )}
        >
          <Flag size={14} aria-hidden /> Flag
        </button>
      </GameBar>
      <div className="relative grid w-[min(26rem,86vw)] grid-cols-10 gap-1 rounded-[14px] bg-black/25 p-1.5">
        {m.cells.map((c, i) => (
          <button
            key={i}
            type="button"
            aria-label={c.open ? (c.mine ? 'Mine' : `${c.near} mines near`) : c.flag ? 'Flagged' : 'Hidden'}
            onClick={() => open(i)}
            onContextMenu={(e) => {
              e.preventDefault()
              setM((x) => mines.toggleFlag(x, i))
            }}
            disabled={done}
            className={cn(
              'grid aspect-square place-items-center rounded-[6px] text-sm font-bold tabular-nums transition-colors',
              c.open
                ? c.mine
                  ? 'bg-danger/70 text-white'
                  : 'bg-transparent text-fg'
                : 'bg-fg/20 shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] hover:bg-fg/30',
            )}
            style={c.open && !c.mine ? { color: NEAR[c.near] } : undefined}
          >
            {c.open ? c.mine ? <Bomb size={14} /> : c.near || '' : c.flag ? <Flag size={13} className="text-accent" /> : ''}
          </button>
        ))}
        {done && (
          <div className="pointer-events-none absolute inset-x-0 -bottom-10 text-center font-display text-xl text-fg">
            {won ? `Cleared in ${secs}s` : 'Boom. Try again?'}
          </div>
        )}
      </div>
      <p className="mt-6 text-sm text-fg-subtle">Click to open, right-click (or Flag mode) to flag. The first click is always safe.</p>
    </div>
  )
}
