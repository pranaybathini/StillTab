/** Snake on a w×h grid that wraps at the edges, or is walled when `wrap` is false. Pure; `rand` places food. */
export type Pt = { x: number; y: number }
export type SnakeDir = 'up' | 'down' | 'left' | 'right'
export type Snake = {
  w: number
  h: number
  body: Pt[]
  dir: SnakeDir
  next: SnakeDir
  food: Pt
  alive: boolean
  score: number
  wrap: boolean
}

const DELTA: Record<SnakeDir, Pt> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }
const OPPOSITE: Record<SnakeDir, SnakeDir> = { up: 'down', down: 'up', left: 'right', right: 'left' }
const same = (a: Pt, b: Pt) => a.x === b.x && a.y === b.y

const placeFood = (w: number, h: number, body: Pt[], rand: () => number): Pt => {
  const free: Pt[] = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!body.some((p) => p.x === x && p.y === y)) free.push({ x, y })
  return free[Math.floor(rand() * free.length)] ?? { x: 0, y: 0 }
}

export const newSnake = (w: number, h: number, rand: () => number, wrap = true): Snake => {
  const cy = Math.floor(h / 2)
  const body = [2, 1, 0].map((x) => ({ x, y: cy }))
  return { w, h, body, dir: 'right', next: 'right', food: placeFood(w, h, body, rand), alive: true, score: 0, wrap }
}

/** Queues a turn; reversing onto itself is ignored. */
export const turn = (s: Snake, d: SnakeDir): Snake => (d === OPPOSITE[s.dir] ? s : { ...s, next: d })

export const step = (s: Snake, rand: () => number): Snake => {
  if (!s.alive) return s
  const dir = s.next
  const head = s.body[0]
  const raw = { x: head.x + DELTA[dir].x, y: head.y + DELTA[dir].y }
  if (!s.wrap && (raw.x < 0 || raw.y < 0 || raw.x >= s.w || raw.y >= s.h)) return { ...s, dir, alive: false }
  const n = { x: (raw.x + s.w) % s.w, y: (raw.y + s.h) % s.h }
  const eats = same(n, s.food)
  const body = [n, ...(eats ? s.body : s.body.slice(0, -1))]
  if (body.slice(1).some((p) => same(p, n))) return { ...s, dir, alive: false }
  return { ...s, dir, body, food: eats ? placeFood(s.w, s.h, body, rand) : s.food, score: s.score + (eats ? 1 : 0) }
}
