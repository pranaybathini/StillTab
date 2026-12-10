/** Endless runner. World is 600 × 200 units, y measured up from the ground. Pure: `rand` places obstacles. */
export type Level = 'easy' | 'medium' | 'hard'
export const W = 600
export const H = 200
export const PLAYER = { x: 50, w: 26, stand: 30, duck: 18 }
export type Obstacle = { x: number; w: number; h: number; y: number; kind: 'cactus' | 'bird' }
export type Dino = {
  dist: number
  speed: number
  y: number
  vy: number
  duck: boolean
  obstacles: Obstacle[]
  wait: number
  alive: boolean
  score: number
}
export type DinoInput = { jump: boolean; duck: boolean }

export const CONFIG = {
  easy: { speed: 220, accel: 4, max: 420, gap: [0.9, 1.8], birds: 0 },
  medium: { speed: 280, accel: 6, max: 560, gap: [0.7, 1.4], birds: 0.2 },
  hard: { speed: 340, accel: 8, max: 700, gap: [0.55, 1.1], birds: 0.35 },
} as const

const JUMP = 520
const GRAVITY = 1700

export const init = (level: Level): Dino => ({
  dist: 0,
  speed: CONFIG[level].speed,
  y: 0,
  vy: 0,
  duck: false,
  obstacles: [],
  wait: 1.2,
  alive: true,
  score: 0,
})

const spawn = (level: Level, rand: () => number): Obstacle => {
  if (rand() < CONFIG[level].birds) return { x: W + 10, w: 28, h: 16, y: 22, kind: 'bird' }
  const h = 26 + Math.floor(rand() * 19)
  return { x: W + 10, w: 14 + Math.floor(rand() * 13), h, y: 0, kind: 'cactus' }
}

export const hits = (d: Dino): boolean => {
  const ph = d.duck && d.y === 0 ? PLAYER.duck : PLAYER.stand
  const a = { l: PLAYER.x + 4, r: PLAYER.x + PLAYER.w - 4, b: d.y, t: d.y + ph - 4 }
  return d.obstacles.some((o) => a.r > o.x + 3 && a.l < o.x + o.w - 3 && a.t > o.y + 2 && a.b < o.y + o.h - 2)
}

export const step = (s: Dino, input: DinoInput, dt: number, level: Level, rand: () => number): Dino => {
  if (!s.alive) return s
  const cfg = CONFIG[level]
  let { y, vy } = s
  if (input.jump && y === 0) vy = JUMP
  vy -= (GRAVITY + (input.duck && y > 0 ? 2400 : 0)) * dt
  y = Math.max(0, y + vy * dt)
  if (y === 0) vy = 0
  const speed = Math.min(cfg.max, s.speed + cfg.accel * dt)
  const dx = speed * dt
  let obstacles = s.obstacles.map((o) => ({ ...o, x: o.x - dx })).filter((o) => o.x + o.w > -10)
  let wait = s.wait - dt
  if (wait <= 0) {
    obstacles = [...obstacles, spawn(level, rand)]
    wait = cfg.gap[0] + rand() * (cfg.gap[1] - cfg.gap[0])
  }
  const dist = s.dist + dx
  const next: Dino = { ...s, dist, speed, y, vy, duck: input.duck, obstacles, wait, score: Math.floor(dist / 10) }
  return hits(next) ? { ...next, alive: false } : next
}
