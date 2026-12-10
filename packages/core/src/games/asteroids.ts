/** Rotate, thrust and shoot in a wrapping field. World is 400 × 300 units. Pure: `rand` shapes each wave. */
export type Level = 'easy' | 'medium' | 'hard'
export const W = 400
export const H = 300
export const RADIUS = { 3: 24, 2: 14, 1: 8 } as const
export type Size = 1 | 2 | 3
export type Rock = { x: number; y: number; vx: number; vy: number; size: Size }
export type Bullet = { x: number; y: number; vx: number; vy: number; life: number }
export type Ship = { x: number; y: number; a: number; vx: number; vy: number }
export type Asteroids = {
  ship: Ship
  rocks: Rock[]
  bullets: Bullet[]
  cool: number
  safe: number
  lives: number
  wave: number
  score: number
  alive: boolean
}
export type AsteroidsInput = { rot: -1 | 0 | 1; thrust: boolean; fire: boolean }

export const CONFIG = {
  easy: { rocks: 3, speed: 0.8, lives: 4 },
  medium: { rocks: 4, speed: 1, lives: 3 },
  hard: { rocks: 5, speed: 1.3, lives: 3 },
} as const

const POINTS: Record<Size, number> = { 3: 20, 2: 50, 1: 100 }
const wrap = (v: number, max: number) => ((v % max) + max) % max

const makeRock = (size: Size, speed: number, rand: () => number, at?: { x: number; y: number }): Rock => {
  const a = rand() * Math.PI * 2
  const v = (28 + rand() * 30) * speed * (4 - size) * 0.55
  // Waves start at the edges, away from the ship in the middle.
  const edge = rand() < 0.5 ? { x: rand() < 0.5 ? 0 : W, y: rand() * H } : { x: rand() * W, y: rand() < 0.5 ? 0 : H }
  const p = at ?? edge
  return { x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size }
}

export const wave = (n: number, level: Level, rand: () => number): Rock[] =>
  Array.from({ length: Math.min(10, CONFIG[level].rocks + n - 1) }, () => makeRock(3, CONFIG[level].speed, rand))

export const init = (level: Level, rand: () => number): Asteroids => ({
  ship: { x: W / 2, y: H / 2, a: -Math.PI / 2, vx: 0, vy: 0 },
  rocks: wave(1, level, rand),
  bullets: [],
  cool: 0,
  safe: 2,
  lives: CONFIG[level].lives,
  wave: 1,
  score: 0,
  alive: true,
})

export const step = (s: Asteroids, input: AsteroidsInput, dt: number, level: Level, rand: () => number): Asteroids => {
  if (!s.alive) return s
  const cfg = CONFIG[level]
  const a = s.ship.a + input.rot * 3.6 * dt
  let { vx, vy } = s.ship
  if (input.thrust) {
    vx += Math.cos(a) * 190 * dt
    vy += Math.sin(a) * 190 * dt
  }
  const drag = Math.pow(0.55, dt)
  vx *= drag
  vy *= drag
  const ship: Ship = { x: wrap(s.ship.x + vx * dt, W), y: wrap(s.ship.y + vy * dt, H), a, vx, vy }

  let bullets = s.bullets
    .map((b) => ({ ...b, x: wrap(b.x + b.vx * dt, W), y: wrap(b.y + b.vy * dt, H), life: b.life - dt }))
    .filter((b) => b.life > 0)
  let cool = Math.max(0, s.cool - dt)
  if (input.fire && cool === 0 && bullets.length < 5) {
    bullets = [
      ...bullets,
      {
        x: ship.x + Math.cos(a) * 10,
        y: ship.y + Math.sin(a) * 10,
        vx: ship.vx + Math.cos(a) * 320,
        vy: ship.vy + Math.sin(a) * 320,
        life: 0.9,
      },
    ]
    cool = 0.22
  }

  let rocks = s.rocks.map((r) => ({ ...r, x: wrap(r.x + r.vx * dt, W), y: wrap(r.y + r.vy * dt, H) }))
  let score = s.score
  for (const b of [...bullets]) {
    const i = rocks.findIndex((r) => Math.hypot(r.x - b.x, r.y - b.y) < RADIUS[r.size])
    if (i < 0) continue
    const r = rocks[i]
    score += POINTS[r.size]
    const kids: Rock[] =
      r.size > 1 ? [makeRock((r.size - 1) as Size, cfg.speed, rand, r), makeRock((r.size - 1) as Size, cfg.speed, rand, r)] : []
    rocks = [...rocks.filter((_, k) => k !== i), ...kids]
    bullets = bullets.filter((x) => x !== b)
  }

  let { lives, safe, wave: w } = s
  safe = Math.max(0, safe - dt)
  let out = ship
  if (safe === 0 && rocks.some((r) => Math.hypot(r.x - ship.x, r.y - ship.y) < RADIUS[r.size] + 6)) {
    lives -= 1
    safe = 2
    out = { x: W / 2, y: H / 2, a: -Math.PI / 2, vx: 0, vy: 0 }
  }
  if (!rocks.length) {
    w += 1
    rocks = wave(w, level, rand)
    score += 100
  }
  return { ship: out, rocks, bullets, cool, safe, lives: Math.max(0, lives), wave: w, score, alive: lives > 0 }
}
