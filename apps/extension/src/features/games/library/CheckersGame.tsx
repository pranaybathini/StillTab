import { useEffect, useMemo, useRef, useState } from 'react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { useRng } from './shared/useRng'

const { checkers } = games

export default function CheckersGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const [s, setS] = useState(checkers.start)
  const [sel, setSel] = useState<number | null>(null)
  const [moves, setMoves] = useState(0)
  const [note, setNote] = useState('')
  const ended = useRef(false)
  const result = checkers.result(s)
  const legal = useMemo(() => checkers.legalMoves(s), [s])
  const mustJump = legal.some((m) => m.captures.length)
  const targets = sel === null ? [] : legal.filter((m) => m.from === sel)
  const counts = checkers.counts(s)

  useEffect(() => {
    if (s.turn !== 'b' || result || paused) return
    const t = window.setTimeout(() => {
      const m = checkers.bestMove(s, difficulty, rng)
      if (m) setS(checkers.apply(s, m))
    }, 500)
    return () => window.clearTimeout(t)
  }, [s, result, paused]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!result || ended.current) return
    ended.current = true
    const t = window.setTimeout(() => onFinish({ outcome: result === 'r' ? 'win' : 'loss', score: moves }), 1200)
    return () => window.clearTimeout(t)
  }, [result]) // eslint-disable-line react-hooks/exhaustive-deps

  const click = (i: number) => {
    if (s.turn !== 'r' || result || paused) return
    const hit = targets.find((m) => m.to === i)
    if (hit) {
      setS(checkers.apply(s, hit))
      setMoves((n) => n + 1)
      setSel(null)
      setNote('')
      return
    }
    const mine = s.b[i] && s.b[i].toLowerCase() === 'r'
    if (mine && legal.some((m) => m.from === i)) {
      setSel(i)
      setNote('')
    } else {
      setSel(null)
      if (mine && mustJump) setNote('You must make a capture.')
    }
  }

  const message =
    result === 'r'
      ? 'You win!'
      : result === 'b'
        ? 'Stilltab wins'
        : result === 'draw'
          ? 'A draw'
          : s.turn === 'r'
            ? note || (mustJump ? 'Capture! It is compulsory.' : 'Your move')
            : 'Thinking…'

  return (
    <div className="grid justify-items-center gap-4">
      <Hud
        stats={[
          ['You', counts.r],
          ['Stilltab', counts.b],
          ['Moves', moves],
        ]}
      />
      <div
        role="grid"
        aria-label="Checkers board. You play the light pieces at the bottom."
        className="grid w-full max-w-[28rem] grid-cols-8 overflow-hidden rounded-[12px]"
      >
        {Array.from({ length: 64 }, (_, i) => {
          const p = s.b[i]
          const dark = ((i >> 3) + (i & 7)) % 2 === 1
          const target = targets.some((m) => m.to === i)
          return (
            <button
              key={i}
              type="button"
              role="gridcell"
              disabled={!dark}
              aria-label={`Row ${(i >> 3) + 1}, column ${(i & 7) + 1}${p ? `, ${p.toLowerCase() === 'r' ? 'your' : 'Stilltab’s'} ${p === p.toUpperCase() ? 'king' : 'piece'}` : ''}`}
              onClick={() => click(i)}
              className={cn(
                'relative grid aspect-square place-items-center outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent',
                dark ? 'bg-[#6e8a6a]' : 'bg-[#dfe4d2]',
                sel === i && 'ring-4 ring-inset ring-accent',
              )}
            >
              {p && (
                <span
                  className={cn(
                    'grid size-[78%] place-items-center rounded-full text-sm font-bold shadow-[0_2px_0_rgba(0,0,0,0.35)]',
                    p.toLowerCase() === 'r' ? 'bg-[#f6efe0] text-[#6e8a6a]' : 'bg-[#2a2d28] text-[#dfe4d2]',
                  )}
                  aria-hidden
                >
                  {p === p.toUpperCase() ? '♛' : ''}
                </span>
              )}
              {target && <span aria-hidden className="absolute size-1/3 rounded-full bg-black/30" />}
            </button>
          )
        })}
      </div>
      <p className="h-7 font-display text-xl text-fg" aria-live="polite">
        {message}
      </p>
    </div>
  )
}
