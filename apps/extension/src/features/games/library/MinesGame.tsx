import { useEffect, useRef, useState } from 'react'
import { Bomb, Flag } from 'lucide-react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { Hud, Pill } from './shared/Hud'
import { useRng } from './shared/useRng'

const { mines } = games
const BOARD = { easy: { w: 8, h: 8, count: 10 }, medium: { w: 10, h: 10, count: 16 }, hard: { w: 12, h: 12, count: 32 } } as const
const NEAR = ['', '#5b9bea', '#4fb06d', '#e0685a', '#9a7be0', '#d08a4a', '#46b5b5', 'currentColor', 'currentColor']

export default function MinesGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const cfg = BOARD[difficulty]
  const rng = useRng(seed)
  const [m, setM] = useState(() => mines.newMines(cfg.w, cfg.h, cfg.count))
  const [flagMode, setFlagMode] = useState(false)
  const [started, setStarted] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const won = mines.minesWon(m)
  const done = won || m.lost
  const secs = started ? Math.floor(((done ? now : Date.now()) - started) / 1000) : 0
  const flagsWrong = useRef(false)

  useEffect(() => {
    if (!started || done || paused) return
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [started, done, paused])

  useEffect(() => {
    if (!done) return
    const t = window.setTimeout(
      () => onFinish({ outcome: won ? 'win' : 'loss', score: Math.max(1, secs), perfect: won && !flagsWrong.current }),
      900,
    )
    return () => window.clearTimeout(t)
  }, [done]) // eslint-disable-line react-hooks/exhaustive-deps

  const open = (i: number) => {
    if (paused) return
    if (!started) setStarted(Date.now())
    setNow(Date.now())
    setM((x) => {
      if (flagMode) {
        const next = mines.toggleFlag(x, i)
        if (next.cells[i].flag && !next.cells[i].mine) flagsWrong.current = true
        return next
      }
      return mines.reveal(x, i, rng)
    })
  }
  const flags = m.cells.filter((c) => c.flag).length

  return (
    <div className="grid justify-items-center gap-4">
      <Hud stats={[['Mines', cfg.count - flags]]}>
        <Pill pressed={flagMode} onClick={() => setFlagMode((f) => !f)}>
          <Flag size={14} aria-hidden /> Flag
        </Pill>
      </Hud>
      <div
        className="relative grid w-full max-w-[28rem] gap-1 rounded-[14px] bg-black/25 p-1.5"
        style={{ gridTemplateColumns: `repeat(${cfg.w}, 1fr)` }}
      >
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
      </div>
      <p className="text-sm text-fg-subtle">Click to open, right-click (or Flag mode) to flag. The first click is always safe.</p>
    </div>
  )
}
