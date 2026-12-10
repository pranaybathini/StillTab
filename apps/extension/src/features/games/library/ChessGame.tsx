import { useEffect, useMemo, useRef, useState } from 'react'
import { Flag } from 'lucide-react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { Hud, Pill } from './shared/Hud'
import { useRng } from './shared/useRng'

const { chess } = games
const GLYPH: Record<string, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
const PROMOS = ['q', 'r', 'b', 'n'] as const

type Played = { text: string; from: number; to: number }

export default function ChessGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const [pos, setPos] = useState(chess.startPosition)
  const [sel, setSel] = useState<number | null>(null)
  const [promo, setPromo] = useState<{ from: number; to: number } | null>(null)
  const [log, setLog] = useState<Played[]>([])
  const [thinking, setThinking] = useState(false)
  const [keys, setKeys] = useState<string[]>(() => [chess.positionKey(chess.startPosition())])
  const ended = useRef(false)
  const base = chess.status(pos)
  const status = base === 'playing' && chess.threefold(keys) ? ('repetition' as const) : base
  const mine = pos.turn === 'w'
  const legal = useMemo(() => chess.legalMoves(pos), [pos])
  const targets = sel === null ? [] : legal.filter((m) => m.from === sel)
  const check = status === 'playing' || status === 'checkmate' ? chess.inCheck(pos) : false
  const kingAt = check ? pos.b.indexOf(pos.turn === 'w' ? 'K' : 'k') : -1
  const last = log[log.length - 1]
  const yourMoves = log.filter((_, i) => i % 2 === 0).length

  const play = (m: games.chess.Move) => {
    setLog((l) => [...l, { text: chess.describe(pos, m), from: m.from, to: m.to }])
    const next = chess.make(pos, m)
    setPos(next)
    setKeys((k) => [...k, chess.positionKey(next)])
    setSel(null)
    setPromo(null)
  }

  // The computer answers after a short beat, so the board repaints first.
  useEffect(() => {
    if (mine || status !== 'playing' || paused) return
    setThinking(true)
    const t = window.setTimeout(() => {
      const m = chess.bestMove(pos, difficulty, rng)
      setThinking(false)
      if (m) play(m)
    }, 350)
    return () => window.clearTimeout(t)
  }, [pos, paused]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (status === 'playing' || ended.current) return
    ended.current = true
    const win = status === 'checkmate' && !mine
    const t = window.setTimeout(() => onFinish({ outcome: win ? 'win' : 'loss', score: yourMoves }), 1400)
    return () => window.clearTimeout(t)
  }, [status]) // eslint-disable-line react-hooks/exhaustive-deps

  const click = (i: number) => {
    if (!mine || status !== 'playing' || paused || promo) return
    const hit = targets.filter((m) => m.to === i)
    if (hit.length) {
      if (hit[0].promo) setPromo({ from: hit[0].from, to: i })
      else play(hit[0])
      return
    }
    setSel(pos.b[i] && chess.sideOf(pos.b[i]) === 'w' && legal.some((m) => m.from === i) ? i : null)
  }

  const message =
    status === 'checkmate'
      ? mine
        ? 'Checkmate. Stilltab wins.'
        : 'Checkmate. You win!'
      : status === 'stalemate'
        ? 'Stalemate. A draw.'
        : status === 'repetition'
          ? 'A draw: the same position three times.'
          : status === 'fifty'
            ? 'Drawn by the fifty-move rule.'
            : status === 'insufficient'
              ? 'A draw: not enough pieces to mate.'
              : thinking
                ? 'Thinking…'
                : check
                  ? 'Check!'
                  : mine
                    ? 'Your move'
                    : ''

  return (
    <div className="grid justify-items-center gap-4">
      <Hud stats={[['Your moves', yourMoves]]}>
        <Pill
          onClick={() =>
            status === 'playing' && !ended.current && ((ended.current = true), onFinish({ outcome: 'loss', score: yourMoves }))
          }
        >
          <Flag size={14} aria-hidden /> Resign
        </Pill>
      </Hud>
      <div
        role="grid"
        aria-label="Chess board. You play white."
        className="grid w-full max-w-[30rem] grid-cols-8 overflow-hidden rounded-[12px]"
      >
        {Array.from({ length: 64 }, (_, i) => {
          const p = pos.b[i]
          const dark = ((i >> 3) + (i & 7)) % 2 === 1
          const target = targets.some((m) => m.to === i)
          return (
            <button
              key={i}
              type="button"
              role="gridcell"
              aria-label={`${chess.squareName(i)}${p ? `, ${chess.sideOf(p) === 'w' ? 'white' : 'black'} ${GLYPH[p.toLowerCase()] ? p.toLowerCase() : ''}` : ''}`}
              onClick={() => click(i)}
              className={cn(
                'relative grid aspect-square place-items-center text-[clamp(1.6rem,7.5vw,2.8rem)] leading-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent',
                dark ? 'bg-[#6e8a6a]' : 'bg-[#dfe4d2]',
                (last?.from === i || last?.to === i) && 'after:absolute after:inset-0 after:bg-[#f0d24a]/35',
                sel === i && 'ring-4 ring-inset ring-accent',
                kingAt === i && 'bg-danger/70',
              )}
            >
              {p && (
                <span
                  className={cn(
                    'relative z-10 drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]',
                    chess.sideOf(p) === 'w' ? 'text-[#fbf8ee]' : 'text-[#1d201c]',
                  )}
                  aria-hidden
                >
                  {GLYPH[p.toLowerCase()]}
                </span>
              )}
              {target && (
                <span
                  aria-hidden
                  className={cn(
                    'absolute z-20 rounded-full bg-black/30',
                    p ? 'inset-1 border-4 border-black/30 bg-transparent' : 'size-1/4',
                  )}
                />
              )}
            </button>
          )
        })}
      </div>
      {promo && (
        <div role="group" aria-label="Promote to" className="flex gap-2">
          {PROMOS.map((k) => (
            <button
              key={k}
              type="button"
              aria-label={`Promote to ${k === 'n' ? 'knight' : k === 'q' ? 'queen' : k === 'r' ? 'rook' : 'bishop'}`}
              onClick={() => play({ from: promo.from, to: promo.to, promo: k })}
              className="grid size-12 place-items-center rounded-field bg-surface-sunken text-3xl text-fg hover:bg-surface-hover"
            >
              {GLYPH[k]}
            </button>
          ))}
        </div>
      )}
      <p className="h-7 font-display text-xl text-fg" aria-live="polite">
        {message}
      </p>
      {log.length > 0 && (
        <ol className="flex max-w-[30rem] flex-wrap gap-x-3 gap-y-1 text-xs text-fg-subtle tabular-nums" aria-label="Moves">
          {log.map((m, i) => (
            <li key={i}>
              {i % 2 === 0 ? `${i / 2 + 1}. ` : ''}
              {m.text}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
