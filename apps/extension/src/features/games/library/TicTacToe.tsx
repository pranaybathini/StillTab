import { useEffect, useRef, useState } from 'react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { useRng } from './shared/useRng'

const { tictactoe } = games
const empty = (): games.tictactoe.TBoard => Array(9).fill('')

/** Easy plays carelessly, medium slips one move in three, hard never errs: against it a draw is the best you can do, and counts as a win. */
export default function TicTacToe({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const [b, setB] = useState(empty)
  const result = tictactoe.winnerOf(b)
  const xs = b.filter((v) => v === 'X').length
  const os = b.filter((v) => v === 'O').length
  const computerTurn = !result && xs > os
  const ended = useRef(false)

  useEffect(() => {
    if (!computerTurn || paused) return
    const t = window.setTimeout(() => {
      const free = b.flatMap((v, i) => (v ? [] : [i]))
      const slip = difficulty === 'medium' && rng() < 0.33
      const i = slip ? free[Math.floor(rng() * free.length)] : tictactoe.bestMove(b, 'O', rng, difficulty === 'easy')
      if (i >= 0) setB((x) => x.map((v, k) => (k === i ? 'O' : v)) as games.tictactoe.TBoard)
    }, 350)
    return () => window.clearTimeout(t)
  }, [computerTurn, b, difficulty, paused, rng])

  useEffect(() => {
    if (!result || ended.current) return
    ended.current = true
    const win = result === 'X' || (result === 'draw' && difficulty === 'hard')
    const t = window.setTimeout(() => onFinish({ outcome: win ? 'win' : 'loss', score: xs }), 900)
    return () => window.clearTimeout(t)
  }, [result]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="grid justify-items-center gap-4">
      <Hud stats={[['Your moves', xs]]} />
      <div className="grid w-full max-w-[20rem] grid-cols-3 gap-2">
        {b.map((v, i) => (
          <button
            key={i}
            type="button"
            aria-label={v || `Square ${i + 1}`}
            disabled={!!v || !!result || computerTurn || paused}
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
