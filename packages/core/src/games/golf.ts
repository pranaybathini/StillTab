/**
 * Mini golf: a top-down course of walls, sand and (on hard) moving blockers. Fewest strokes wins.
 * The playfield is 480 × 300 with a wall all round. A hole is sunk when the ball reaches the cup slowly enough; the cup is
 * bigger and more forgiving on easy. A hole is picked up after MAX_STROKES.
 */
import { applyFriction, bounceInBox, collideRect, speedOf, type Ball, type Rect } from './physics'

export type Level = 'easy' | 'medium' | 'hard'
export const W = 480
export const H = 300
export const WALL = 14
export const MAX_STROKES = 7
export const MAX_SPEED = 620
export const BOX = { x0: WALL, y0: WALL, x1: W - WALL, y1: H - WALL }
export const CONFIG = {
  easy: { holes: 3, cup: 12, capture: 330, friction: 1.55, movers: false },
  medium: { holes: 5, cup: 10, capture: 230, friction: 1.25, movers: false },
  hard: { holes: 7, cup: 8.5, capture: 170, friction: 1.1, movers: true },
} as const

export type Mover = { x: number; y: number; w: number; h: number; dx: number; dy: number; amp: number; rate: number; phase: number }
export type Hole = {
  par: number
  start: { x: number; y: number }
  cup: { x: number; y: number }
  walls: Rect[]
  sand: Rect[]
  movers: Mover[]
}

const R = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
export const HOLES: Hole[] = [
  { par: 2, start: { x: 70, y: 150 }, cup: { x: 410, y: 150 }, walls: [], sand: [], movers: [] },
  { par: 3, start: { x: 70, y: 150 }, cup: { x: 410, y: 150 }, walls: [R(220, 90, 30, 120)], sand: [], movers: [] },
  { par: 3, start: { x: 60, y: 60 }, cup: { x: 420, y: 240 }, walls: [R(200, 14, 24, 190)], sand: [R(300, 190, 90, 80)], movers: [] },
  { par: 3, start: { x: 60, y: 150 }, cup: { x: 420, y: 150 }, walls: [R(150, 14, 20, 150), R(300, 136, 20, 150)], sand: [], movers: [] },
  {
    par: 4,
    start: { x: 60, y: 240 },
    cup: { x: 420, y: 60 },
    walls: [R(130, 100, 220, 20), R(130, 180, 220, 20)],
    sand: [R(380, 120, 70, 60)],
    movers: [],
  },
  {
    par: 3,
    start: { x: 60, y: 150 },
    cup: { x: 420, y: 150 },
    walls: [R(220, 14, 20, 90), R(220, 196, 20, 90)],
    sand: [],
    movers: [{ x: 225, y: 118, w: 10, h: 64, dx: 0, dy: 1, amp: 40, rate: 1.4, phase: 0 }],
  },
  {
    par: 4,
    start: { x: 50, y: 150 },
    cup: { x: 430, y: 150 },
    walls: [R(150, 14, 18, 110), R(150, 176, 18, 110), R(300, 60, 18, 180)],
    sand: [R(330, 20, 120, 40)],
    movers: [{ x: 230, y: 130, w: 10, h: 40, dx: 0, dy: 1, amp: 100, rate: 1.9, phase: 1 }],
  },
]

export type Golf = {
  hole: number
  ball: Ball
  strokes: number[]
  moving: boolean
  sunk: boolean
  clock: number
  done: boolean
  level: Level
}

export const holeCount = (level: Level) => CONFIG[level].holes
export const parTotal = (level: Level) => HOLES.slice(0, CONFIG[level].holes).reduce((s, h) => s + h.par, 0)
export const total = (g: Golf) => g.strokes.reduce((a, b) => a + b, 0)

const startBall = (h: Hole): Ball => ({ x: h.start.x, y: h.start.y, vx: 0, vy: 0, r: 5 })
export const init = (level: Level): Golf => ({
  hole: 0,
  ball: startBall(HOLES[0]),
  strokes: [0],
  moving: false,
  sunk: false,
  clock: 0,
  done: false,
  level,
})

export const moverRect = (m: Mover, clock: number): Rect => ({
  x: m.x + (m.dx ? Math.sin(clock * m.rate + m.phase) * m.amp : 0),
  y: m.y + (m.dy ? Math.sin(clock * m.rate + m.phase) * m.amp : 0),
  w: m.w,
  h: m.h,
})

export const shoot = (g: Golf, angle: number, power: number): Golf => {
  if (g.moving || g.sunk || g.done) return g
  const p = Math.max(0.06, Math.min(1, power)) * MAX_SPEED
  const strokes = g.strokes.map((n, i) => (i === g.hole ? n + 1 : n))
  return { ...g, ball: { ...g.ball, vx: Math.cos(angle) * p, vy: Math.sin(angle) * p }, strokes, moving: true }
}

export const step = (g: Golf, dt: number): Golf => {
  if (!g.moving || g.done) return g
  const cfg = CONFIG[g.level]
  const hole = HOLES[g.hole]
  const ball = { ...g.ball }
  let clock = g.clock
  let sunk = false
  const subs = 5
  for (let n = 0; n < subs && !sunk; n++) {
    const h = dt / subs
    clock += h
    ball.x += ball.vx * h
    ball.y += ball.vy * h
    bounceInBox(ball, BOX, 0.82)
    for (const w of hole.walls) collideRect(ball, w, 0.82)
    if (cfg.movers) for (const m of hole.movers) collideRect(ball, moverRect(m, clock), 1)
    const inSand = hole.sand.some((s) => ball.x > s.x && ball.x < s.x + s.w && ball.y > s.y && ball.y < s.y + s.h)
    applyFriction(ball, h, cfg.friction + (inSand ? 3.2 : 0), 7)
    if (Math.hypot(ball.x - hole.cup.x, ball.y - hole.cup.y) < cfg.cup && speedOf(ball) < cfg.capture) {
      sunk = true
      ball.x = hole.cup.x
      ball.y = hole.cup.y
      ball.vx = 0
      ball.vy = 0
    }
  }
  const strokes = g.strokes[g.hole]
  const pickedUp = !sunk && speedOf(ball) === 0 && strokes >= MAX_STROKES
  const stopped = speedOf(ball) === 0
  return { ...g, ball, clock, sunk: sunk || pickedUp, moving: !sunk && !stopped }
}

/** Moves on to the next hole (or finishes the round). Call once a hole is sunk. */
export const nextHole = (g: Golf): Golf => {
  const next = g.hole + 1
  if (next >= CONFIG[g.level].holes) return { ...g, done: true, sunk: false }
  return { ...g, hole: next, ball: startBall(HOLES[next]), strokes: [...g.strokes, 0], moving: false, sunk: false }
}
