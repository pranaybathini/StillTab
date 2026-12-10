import { useEffect, useRef, useState } from 'react'
import { Flag, RotateCcw } from 'lucide-react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { Hud, Pill } from './shared/Hud'
import { useRng } from './shared/useRng'

const { solitaire: sol } = games
const label = (c: number) => `${sol.RANKS[sol.rankOf(c)]}${sol.SUITS[sol.suitOf(c)]}`

function Card({
  c,
  selected,
  onClick,
  onDouble,
  small = false,
}: {
  c: number
  selected?: boolean
  onClick?: () => void
  onDouble?: () => void
  small?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onDoubleClick={onDouble}
      aria-label={label(c)}
      aria-pressed={selected}
      className={cn(
        'flex h-full w-full items-start justify-start rounded-[6px] bg-[#f6efe0] px-1 pt-0.5 text-left font-semibold leading-none shadow-[0_1px_2px_rgba(0,0,0,0.45)] outline-none focus-visible:ring-2 focus-visible:ring-accent',
        small ? 'text-xs' : 'text-[clamp(0.7rem,2.6vw,1rem)]',
        sol.isRed(c) ? 'text-[#c0392b]' : 'text-[#232622]',
        selected && 'ring-2 ring-accent',
      )}
    >
      {label(c)}
    </button>
  )
}

const Back = () => <div aria-hidden className="size-full rounded-[6px] bg-accent/45 shadow-[inset_0_0_0_2px_rgba(255,255,255,0.18)]" />
const Slot = ({ children, onClick, label: l }: { children?: React.ReactNode; onClick?: () => void; label: string }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={l}
    className="relative size-full rounded-[6px] bg-black/25 outline-none focus-visible:ring-2 focus-visible:ring-accent"
  >
    {children}
  </button>
)

export default function SolitaireGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const [s, setS] = useState(() => sol.deal(difficulty, rng))
  const [sel, setSel] = useState<games.solitaire.From | null>(null)
  const [secs, setSecs] = useState(0)
  const ended = useRef(false)
  const won = sol.won(s)
  const stuck = !won && !sol.hasMoves(s)

  useEffect(() => {
    if (paused || won || ended.current) return
    const t = window.setInterval(() => setSecs((x) => x + 1), 1000)
    return () => window.clearInterval(t)
  }, [paused, won])
  useEffect(() => {
    if (!won || ended.current) return
    ended.current = true
    const t = window.setTimeout(() => onFinish({ outcome: 'win', score: Math.max(1, secs), seconds: secs }), 900)
    return () => window.clearTimeout(t)
  }, [won]) // eslint-disable-line react-hooks/exhaustive-deps

  const give = () => {
    if (ended.current) return
    ended.current = true
    onFinish({ outcome: 'loss', score: secs, seconds: secs })
  }
  const same = (a: games.solitaire.From, b: games.solitaire.From) => JSON.stringify(a) === JSON.stringify(b)
  const pick = (f: games.solitaire.From) => !paused && setSel((cur) => (cur && same(cur, f) ? null : f))
  const drop = (t: games.solitaire.To) => {
    if (!sel || paused) return
    if (sol.canMove(s, sel, t)) setS(sol.move(s, sel, t))
    setSel(null)
  }
  const auto = (f: games.solitaire.From) => {
    const t = sol.autoTarget(s, f)
    if (t) {
      setS(sol.move(s, f, t))
      setSel(null)
    }
  }
  const passesLeft = Number.isFinite(s.maxPasses) ? s.maxPasses - s.passes : null

  return (
    <div className="grid justify-items-center gap-4">
      <Hud stats={[['Moves', s.moves]]}>
        {passesLeft !== null && (
          <span className="rounded-full bg-surface-sunken px-3 py-1.5 text-sm text-fg-muted">Stock passes left: {passesLeft}</span>
        )}
        <Pill onClick={give}>
          <Flag size={14} aria-hidden /> Give up
        </Pill>
      </Hud>
      <div className="grid w-full max-w-[38rem] gap-1.5 sm:gap-3" style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
        <div className="aspect-[5/7]">
          <Slot
            label={s.stock.length ? 'Stock. Draw cards' : sol.canDraw(s) ? 'Stock empty. Turn the waste over' : 'Stock empty'}
            onClick={() => (setSel(null), setS(sol.drawCards(s)))}
          >
            {s.stock.length ? <Back /> : sol.canDraw(s) ? <RotateCcw className="m-auto text-fg-muted" size={18} aria-hidden /> : null}
          </Slot>
        </div>
        <div className="aspect-[5/7]">
          {s.waste.length ? (
            <Card
              c={s.waste[s.waste.length - 1]}
              selected={!!sel && sel.kind === 'waste'}
              onClick={() => pick({ kind: 'waste' })}
              onDouble={() => auto({ kind: 'waste' })}
            />
          ) : (
            <Slot label="Waste, empty" />
          )}
        </div>
        <div />
        {[0, 1, 2, 3].map((suit) => (
          <div key={suit} className="aspect-[5/7]">
            {s.found[suit].length ? (
              <div className="size-full" onClick={(e) => e.target === e.currentTarget && drop({ kind: 'found' })}>
                <Card
                  c={s.found[suit][s.found[suit].length - 1]}
                  selected={!!sel && sel.kind === 'found' && sel.suit === suit}
                  onClick={() => (sel ? drop({ kind: 'found' }) : pick({ kind: 'found', suit }))}
                />
              </div>
            ) : (
              <Slot label={`${sol.SUITS[suit]} foundation, empty`} onClick={() => drop({ kind: 'found' })}>
                <span className="m-auto text-lg text-fg-subtle" aria-hidden>
                  {sol.SUITS[suit]}
                </span>
              </Slot>
            )}
          </div>
        ))}
        {s.tab.map((col, ci) => (
          <div key={ci} className="relative" style={{ aspectRatio: '5 / 7', gridRow: 2, gridColumn: ci + 1 }}>
            <Slot
              label={`Column ${ci + 1}${col.up.length + col.down.length ? '' : ', empty'}`}
              onClick={() => drop({ kind: 'tab', col: ci })}
            />
            {col.down.map((_, k) => (
              <div key={`d${k}`} className="pointer-events-none absolute inset-x-0" style={{ top: `${k * 14}%`, aspectRatio: '5 / 7' }}>
                <Back />
              </div>
            ))}
            {col.up.map((c, k) => (
              <div
                key={c}
                className="absolute inset-x-0"
                style={{ top: `${(col.down.length + k) * 14 + (k ? 0 : 0)}%`, aspectRatio: '5 / 7' }}
              >
                <Card
                  c={c}
                  selected={!!sel && sel.kind === 'tab' && sel.col === ci && k >= sel.index}
                  onClick={() =>
                    sel && !(sel.kind === 'tab' && sel.col === ci)
                      ? drop({ kind: 'tab', col: ci })
                      : pick({ kind: 'tab', col: ci, index: k })
                  }
                  onDouble={() => k === col.up.length - 1 && auto({ kind: 'tab', col: ci, index: k })}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
      <div style={{ height: '8rem' }} aria-hidden />
      <p className="h-7 font-display text-xl text-fg" aria-live="polite">
        {won
          ? 'All four foundations complete!'
          : stuck
            ? 'No moves left. Give up, or start over.'
            : sel
              ? 'Pick where it goes'
              : 'Click a card, then where it goes. Double-click sends it up.'}
      </p>
    </div>
  )
}
