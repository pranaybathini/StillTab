import { useEffect, useRef, useState } from 'react'
import { arcade, games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { Hud } from './shared/Hud'
import { useRng } from './shared/useRng'

const { snake } = games
const KEYS: Record<string, games.snake.SnakeDir> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
}
/** Board, how quickly it speeds up, and whether the edges are walls. */
const CFG = {
  easy: { w: 16, h: 12, start: 150, floor: 95, wrap: true },
  medium: { w: 20, h: 14, start: 130, floor: 65, wrap: true },
  hard: { w: 22, h: 15, start: 105, floor: 50, wrap: false },
} as const

export default function SnakeGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const cfg = CFG[difficulty]
  const par = arcade.gameMeta('snake')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const rng = useRng(seed)
  const [s, setS] = useState(() => snake.newSnake(cfg.w, cfg.h, rng, cfg.wrap))
  const [running, setRunning] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const ended = useRef(false)
  useEffect(() => ref.current?.focus(), [])

  useEffect(() => {
    if (!running || !s.alive || paused) return
    const t = window.setTimeout(() => setS((x) => snake.step(x, rng)), Math.max(cfg.floor, cfg.start - s.score * 3))
    return () => window.clearTimeout(t)
  }, [running, s, paused, cfg, rng])

  useEffect(() => {
    if (s.alive || ended.current) return
    ended.current = true
    const t = window.setTimeout(
      () => onFinish({ outcome: s.score >= par ? 'win' : 'loss', score: s.score, level: Math.floor(s.score / 5) + 1 }),
      700,
    )
    return () => window.clearTimeout(t)
  }, [s.alive]) // eslint-disable-line react-hooks/exhaustive-deps

  const body = new Set(s.body.map((p) => p.y * cfg.w + p.x))
  const head = s.body[0].y * cfg.w + s.body[0].x

  return (
    <div className="grid justify-items-center gap-4">
      <Hud
        stats={[
          ['Score', s.score],
          ['Goal', par],
        ]}
      />
      <div
        ref={ref}
        tabIndex={0}
        aria-label="Snake. Arrow keys steer."
        onKeyDown={(e) => {
          const d = KEYS[e.key]
          if (!d || paused) return
          e.preventDefault()
          setS((x) => snake.turn(x, d))
          if (!running && s.alive) setRunning(true)
        }}
        className="relative grid w-full max-w-[36rem] gap-px overflow-hidden rounded-[14px] bg-surface-sunken p-1 outline-none focus-visible:ring-2 focus-visible:ring-accent"
        style={{ gridTemplateColumns: `repeat(${cfg.w}, 1fr)` }}
      >
        {Array.from({ length: cfg.w * cfg.h }, (_, i) => (
          <div
            key={i}
            className={cn(
              'aspect-square rounded-[3px]',
              i === head
                ? 'bg-accent'
                : body.has(i)
                  ? 'bg-accent/70'
                  : i === s.food.y * cfg.w + s.food.x
                    ? 'rounded-full bg-danger'
                    : 'bg-fg/[0.03]',
            )}
          />
        ))}
        {!running && s.alive && (
          <button
            type="button"
            onClick={() => setRunning(true)}
            className="absolute inset-0 grid place-items-center bg-surface-strong/70 text-center"
          >
            <span className="font-display text-2xl text-fg">Press an arrow key to start</span>
          </button>
        )}
      </div>
      <p className="text-sm text-fg-subtle">
        Arrow keys or WASD to steer. {cfg.wrap ? 'The edges wrap around.' : 'The walls are solid.'} Eat {par} to win.
      </p>
    </div>
  )
}
