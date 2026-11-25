import { useEffect, useRef, useState } from 'react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { bestScore, offerScore } from './best'
import { GameBar } from './GameBar'

const { snake } = games
const W = 20
const H = 14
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

export function SnakeGame() {
  const [s, setS] = useState(() => snake.newSnake(W, H, Math.random))
  const [running, setRunning] = useState(false)
  const [best, setBest] = useState(() => bestScore('snake') ?? 0)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus(), [])

  useEffect(() => {
    if (!running || !s.alive) return
    // Speeds up a little as it grows.
    const t = window.setTimeout(() => setS((x) => snake.step(x, Math.random)), Math.max(60, 140 - s.score * 3))
    return () => window.clearTimeout(t)
  }, [running, s])

  useEffect(() => {
    if (!s.alive && offerScore('snake', s.score)) setBest(s.score)
  }, [s.alive, s.score])

  // Pause when the tab is hidden.
  useEffect(() => {
    const onHide = () => document.hidden && setRunning(false)
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  const body = new Set(s.body.map((p) => p.y * W + p.x))
  const head = s.body[0].y * W + s.body[0].x
  const restart = () => (setS(snake.newSnake(W, H, Math.random)), setRunning(true))

  return (
    <div className="grid justify-items-center gap-4">
      <GameBar
        stats={[
          ['Score', s.score],
          ['Best', best],
        ]}
        onNew={restart}
      />
      <div
        ref={ref}
        tabIndex={0}
        aria-label="Snake. Arrow keys steer, Space pauses."
        onKeyDown={(e) => {
          if (e.key === ' ') {
            e.preventDefault()
            return s.alive ? setRunning((r) => !r) : restart()
          }
          const d = KEYS[e.key]
          if (!d) return
          e.preventDefault()
          setS((x) => snake.turn(x, d))
          if (!running && s.alive) setRunning(true)
        }}
        className="relative grid w-[min(36rem,86vw)] gap-px overflow-hidden rounded-[14px] bg-surface-sunken p-1 outline-none focus-visible:ring-2 focus-visible:ring-accent"
        style={{ gridTemplateColumns: `repeat(${W}, 1fr)` }}
      >
        {Array.from({ length: W * H }, (_, i) => (
          <div
            key={i}
            className={cn(
              'aspect-square rounded-[3px]',
              i === head
                ? 'bg-accent'
                : body.has(i)
                  ? 'bg-accent/70'
                  : i === s.food.y * W + s.food.x
                    ? 'rounded-full bg-danger'
                    : 'bg-fg/[0.03]',
            )}
          />
        ))}
        {(!running || !s.alive) && (
          <button
            type="button"
            onClick={() => (s.alive ? setRunning(true) : restart())}
            className="absolute inset-0 grid place-items-center bg-surface-strong/70 text-center"
          >
            <span className="font-display text-2xl text-fg">
              {s.alive ? (s.score ? 'Paused' : 'Press an arrow key to start') : `Game over · ${s.score}`}
            </span>
          </button>
        )}
      </div>
      <p className="text-sm text-fg-subtle">Arrow keys or WASD to steer, Space to pause. The edges wrap around.</p>
    </div>
  )
}
