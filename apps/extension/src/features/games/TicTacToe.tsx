import { useEffect, useState } from 'react'
import { games } from '@stilltab/core'
import { cn, Segmented } from '@stilltab/ui'
import { GameBar } from './GameBar'

const { tictactoe } = games
const empty = (): games.tictactoe.TBoard => Array(9).fill('')

export function TicTacToe() {
  const [b, setB] = useState(empty)
  const [level, setLevel] = useState<'easy' | 'hard'>('easy')
  const [tally, setTally] = useState({ you: 0, me: 0, draw: 0 })
  const result = tictactoe.winnerOf(b)
  const xs = b.filter((v) => v === 'X').length
  const os = b.filter((v) => v === 'O').length
  const computerTurn = !result && xs > os

  useEffect(() => {
    if (!computerTurn) return
    const t = window.setTimeout(() => {
      const i = tictactoe.bestMove(b, 'O', Math.random, level === 'easy')
      if (i >= 0) setB((x) => x.map((v, k) => (k === i ? 'O' : v)) as games.tictactoe.TBoard)
    }, 350)
    return () => window.clearTimeout(t)
  }, [computerTurn, b, level])

  useEffect(() => {
    if (!result) return
    setTally((t) => (result === 'X' ? { ...t, you: t.you + 1 } : result === 'O' ? { ...t, me: t.me + 1 } : { ...t, draw: t.draw + 1 }))
  }, [result])

  return (
    <div className="grid justify-items-center gap-4">
      <GameBar
        stats={[
          ['You', tally.you],
          ['Draws', tally.draw],
          ['Stilltab', tally.me],
        ]}
        onNew={() => setB(empty())}
      />
      <div className="w-56">
        <Segmented
          label="Difficulty"
          size="sm"
          value={level}
          onChange={setLevel}
          options={[
            { value: 'easy', label: 'Easy' },
            { value: 'hard', label: 'Unbeatable' },
          ]}
        />
      </div>
      <div className="grid w-[min(20rem,80vw)] grid-cols-3 gap-2">
        {b.map((v, i) => (
          <button
            key={i}
            type="button"
            aria-label={v || `Square ${i + 1}`}
            disabled={!!v || !!result || computerTurn}
            onClick={() => setB((x) => x.map((c, k) => (k === i ? 'X' : c)) as games.tictactoe.TBoard)}
            className={cn(
              'grid aspect-square place-items-center rounded-[16px] bg-surface-sunken font-display text-5xl transition-colors enabled:hover:bg-surface-hover',
              v === 'X' ? 'text-accent' : 'text-fg',
            )}
          >
            {v}
          </button>
        ))}
      </div>
      <p className="h-7 font-display text-xl text-fg">
        {result === 'X'
          ? 'You win!'
          : result === 'O'
            ? 'Stilltab wins'
            : result === 'draw'
              ? 'A draw'
              : computerTurn
                ? 'Thinking…'
                : 'Your move (X)'}
      </p>
    </div>
  )
}
