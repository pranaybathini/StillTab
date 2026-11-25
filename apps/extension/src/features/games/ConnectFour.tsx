import { useEffect, useState } from 'react'
import { games } from '@stilltab/core'
import { cn, Segmented } from '@stilltab/ui'
import { GameBar } from './GameBar'

const { connect4: c4 } = games
const DEPTH = { gentle: 2, sharp: 4, relentless: 6 } as const
type Level = keyof typeof DEPTH

export function ConnectFour() {
  const [b, setB] = useState<games.connect4.C4>(c4.empty)
  const [level, setLevel] = useState<Level>('gentle')
  const [turn, setTurn] = useState<1 | 2>(1)
  const [hover, setHover] = useState<number | null>(null)
  const [tally, setTally] = useState({ you: 0, draw: 0, me: 0 })
  const res = c4.result(b)
  const line = res && res !== 'draw' ? new Set(res.line) : new Set<number>()

  useEffect(() => {
    if (res || turn !== 2) return
    const t = window.setTimeout(() => {
      const col = c4.bestColumn(b, 2, DEPTH[level])
      const next = col >= 0 ? c4.drop(b, col, 2) : null
      if (next) setB(next)
      setTurn(1)
    }, 450)
    return () => window.clearTimeout(t)
  }, [turn, b, res, level])

  useEffect(() => {
    if (!res) return
    setTally((t) => (res === 'draw' ? { ...t, draw: t.draw + 1 } : res.who === 1 ? { ...t, you: t.you + 1 } : { ...t, me: t.me + 1 }))
  }, [res !== null]) // eslint-disable-line react-hooks/exhaustive-deps

  const play = (col: number) => {
    if (res || turn !== 1) return
    const next = c4.drop(b, col, 1)
    if (!next) return
    setB(next)
    setTurn(2)
  }

  return (
    <div className="grid justify-items-center gap-4">
      <GameBar
        stats={[
          ['You', tally.you],
          ['Draws', tally.draw],
          ['Stilltab', tally.me],
        ]}
        onNew={() => (setB(c4.empty()), setTurn(1))}
      >
        <div className="w-64">
          <Segmented<Level>
            label="Difficulty"
            size="sm"
            value={level}
            onChange={setLevel}
            options={[
              { value: 'gentle', label: 'Gentle' },
              { value: 'sharp', label: 'Sharp' },
              { value: 'relentless', label: 'Relentless' },
            ]}
          />
        </div>
      </GameBar>
      <div className="grid w-[min(28rem,92vw)] grid-cols-7 gap-1.5 rounded-[18px] bg-black/25 p-2" onPointerLeave={() => setHover(null)}>
        {Array.from({ length: c4.COLS }, (_, col) => (
          <button
            key={col}
            type="button"
            aria-label={`Drop in column ${col + 1}`}
            disabled={!!res || turn !== 1}
            onClick={() => play(col)}
            onPointerEnter={() => setHover(col)}
            onFocus={() => setHover(col)}
            className="grid gap-1.5 rounded-[12px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent enabled:hover:bg-fg/[0.06]"
          >
            {Array.from({ length: c4.ROWS }, (_, r) => {
              const i = r * c4.COLS + col
              const v = b[i]
              const ghost = !v && hover === col && turn === 1 && !res && c4.drop(b, col, 1)?.[i] === 1
              return (
                <span
                  key={r}
                  className={cn(
                    'aspect-square rounded-full transition-colors duration-200',
                    v === 1 ? 'bg-accent' : v === 2 ? 'bg-[#e8dcc3]' : ghost ? 'bg-accent/30' : 'bg-fg/[0.07]',
                    line.has(i) && 'ring-2 ring-fg ring-offset-2 ring-offset-transparent',
                  )}
                />
              )
            })}
          </button>
        ))}
      </div>
      <p className="h-7 font-display text-xl text-fg">
        {res === 'draw' ? 'A draw' : res ? (res.who === 1 ? 'You win!' : 'Stilltab wins') : turn === 1 ? 'Your move' : 'Thinking…'}
      </p>
    </div>
  )
}
