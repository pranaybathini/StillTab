/** One-button flyer. World is 320 × 480 units, y down. Pure: `rand` sets each gap's height. */
export type Level = 'easy' | 'medium' | 'hard'
export const W = 320
export const H = 480
export const GROUND = 440
export const BIRD = { x: 80, r: 12 }
export const PIPE_W = 52
export type Pipe = { x: number; gapY: number; passed: boolean }
export type Flap = { y: number; vy: number; pipes: Pipe[]; started: boolean; alive: boolean; score: number }

export const CONFIG = {
  easy: { gap: 160, speed: 110, spacing: 200 },
  medium: { gap: 132, speed: 140, spacing: 180 },
  hard: { gap: 112, speed: 175, spacing: 165 },
} as const

const GRAVITY = 1100
const FLAP = 330

export const init = (): Flap => ({ y: 220, vy: 0, pipes: [], started: false, alive: true, score: 0 })

export const step = (s: Flap, flap: boolean, dt: number, level: Level, rand: () => number): Flap => {
  if (!s.alive) return s
  const cfg = CONFIG[level]
  if (!s.started) return flap ? { ...s, started: true, vy: -FLAP } : s
  const vy = flap ? -FLAP : s.vy + GRAVITY * dt
  const y = s.y + vy * dt
  let pipes = s.pipes.map((p) => ({ ...p, x: p.x - cfg.speed * dt })).filter((p) => p.x + PIPE_W > -10)
  const last = pipes[pipes.length - 1]
  if (!last || last.x < W - cfg.spacing) {
    const margin = 60
    pipes = [...pipes, { x: W + 10, gapY: margin + cfg.gap / 2 + rand() * (GROUND - 2 * margin - cfg.gap), passed: false }]
  }
  let score = s.score
  pipes = pipes.map((p) => {
    if (!p.passed && p.x + PIPE_W / 2 < BIRD.x) {
      score++
      return { ...p, passed: true }
    }
    return p
  })
  const out = y - BIRD.r < 0 || y + BIRD.r > GROUND
  const r = BIRD.r * 0.8
  const hit = pipes.some((p) => BIRD.x + r > p.x && BIRD.x - r < p.x + PIPE_W && Math.abs(y - p.gapY) > cfg.gap / 2 - r)
  return { ...s, y: Math.min(y, GROUND - BIRD.r), vy, pipes, score, alive: !(out || hit) }
}
