/**
 * Pool, played alone: pot every ball in as few shots as you can. Rack size, pocket size and the rules change with the level.
 * On hard the balls must be potted in number order; potting the wrong one puts it back and costs a shot.
 * The cue ball is id 0. Scratching costs a shot and puts the cue ball back on the spot.
 */
import { applyFriction, bounceInBox, collidePair, settled, speedOf, type Ball } from './physics'

export type Level = 'easy' | 'medium' | 'hard'
export const W = 560
export const H = 300
export const RAIL = 24
export const BALL_R = 9
export const BOX = { x0: RAIL, y0: RAIL, x1: W - RAIL, y1: H - RAIL }
export const CUE_SPOT = { x: 160, y: H / 2 }
export const CONFIG = {
  easy: { balls: 5, pocket: 20, cap: 24, ordered: false },
  medium: { balls: 7, pocket: 17, cap: 34, ordered: false },
  hard: { balls: 9, pocket: 15, cap: 42, ordered: true },
} as const
export const MAX_SPEED = 820

export type PoolBall = Ball & { id: number; potted: boolean }
export type Pool = { balls: PoolBall[]; shots: number; fouls: number; next: number; moving: boolean; message: string }

export const pockets = (): { x: number; y: number }[] => [
  { x: BOX.x0, y: BOX.y0 },
  { x: W / 2, y: BOX.y0 - 4 },
  { x: BOX.x1, y: BOX.y0 },
  { x: BOX.x0, y: BOX.y1 },
  { x: W / 2, y: BOX.y1 + 4 },
  { x: BOX.x1, y: BOX.y1 },
]

const rackSpots = (): { x: number; y: number }[] => {
  const out: { x: number; y: number }[] = []
  const d = BALL_R * 2 + 0.5
  for (let row = 0; row < 4; row++) for (let k = 0; k <= row; k++) out.push({ x: 380 + row * d * 0.87, y: H / 2 + (k - row / 2) * d })
  return out
}

export const init = (level: Level, rand: () => number): Pool => {
  const cfg = CONFIG[level]
  const spots = rackSpots().slice(0, cfg.balls)
  const ids = Array.from({ length: cfg.balls }, (_, i) => i + 1)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  const balls: PoolBall[] = [{ id: 0, x: CUE_SPOT.x, y: CUE_SPOT.y, vx: 0, vy: 0, r: BALL_R, potted: false }]
  spots.forEach((s, i) => balls.push({ id: ids[i], x: s.x, y: s.y, vx: 0, vy: 0, r: BALL_R, potted: false }))
  return { balls, shots: 0, fouls: 0, next: 1, moving: false, message: '' }
}

export const cue = (s: Pool) => s.balls.find((b) => b.id === 0)!
export const remaining = (s: Pool) => s.balls.filter((b) => b.id !== 0 && !b.potted).length
export const total = (s: Pool) => s.shots + s.fouls
export const won = (s: Pool) => remaining(s) === 0
export const lost = (s: Pool, level: Level) => !won(s) && !s.moving && total(s) >= CONFIG[level].cap

/** Hit the cue ball: `angle` in radians, `power` from 0 to 1. Ignored while anything is moving. */
export const shoot = (s: Pool, angle: number, power: number): Pool => {
  if (s.moving || won(s)) return s
  const p = Math.max(0.05, Math.min(1, power))
  const balls = s.balls.map((b) =>
    b.id === 0 ? { ...b, vx: Math.cos(angle) * p * MAX_SPEED, vy: Math.sin(angle) * p * MAX_SPEED } : { ...b },
  )
  return { ...s, balls, shots: s.shots + 1, moving: true, message: '' }
}

const free = (balls: PoolBall[], x: number, y: number) => balls.every((b) => b.potted || Math.hypot(b.x - x, b.y - y) > BALL_R * 2.1)

/** Finds a clear spot for a ball put back on the table, starting at `from` and spiralling out. */
const place = (balls: PoolBall[], from: { x: number; y: number }) => {
  for (let k = 0; k < 120; k++) {
    const a = k * 2.4
    const d = k * 2.5
    const x = Math.max(BOX.x0 + BALL_R, Math.min(BOX.x1 - BALL_R, from.x + Math.cos(a) * d))
    const y = Math.max(BOX.y0 + BALL_R, Math.min(BOX.y1 - BALL_R, from.y + Math.sin(a) * d))
    if (free(balls, x, y)) return { x, y }
  }
  return from
}

export const step = (s: Pool, dt: number, level: Level): Pool => {
  if (!s.moving) return s
  const cfg = CONFIG[level]
  const balls = s.balls.map((b) => ({ ...b }))
  let { next, fouls, message } = s
  const subs = 4
  for (let n = 0; n < subs; n++) {
    const h = dt / subs
    const live = balls.filter((b) => !b.potted)
    for (const b of live) {
      b.x += b.vx * h
      b.y += b.vy * h
      bounceInBox(b, BOX, 0.82)
      applyFriction(b, h, 0.85, 6)
    }
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) collidePair(live[i], live[j])
    for (const b of live) {
      if (pockets().some((p) => Math.hypot(b.x - p.x, b.y - p.y) < cfg.pocket)) {
        b.potted = true
        b.vx = 0
        b.vy = 0
      }
    }
  }
  const alive = balls.filter((b) => !b.potted)
  const still = settled(alive, 6)
  if (still) {
    for (const b of alive) {
      b.vx = 0
      b.vy = 0
    }
    const c = balls.find((b) => b.id === 0)!
    if (c.potted) {
      const at = place(balls, CUE_SPOT)
      Object.assign(c, { potted: false, x: at.x, y: at.y })
      fouls += 1
      message = 'Scratch! One extra shot.'
    }
    if (cfg.ordered) {
      // Balls must go in number order: any other ball potted this shot goes back on the table.
      const lowest = () => Math.min(...balls.filter((b) => b.id !== 0 && !b.potted).map((b) => b.id), 99)
      const justPotted = balls
        .filter((b) => b.id !== 0 && b.potted && !s.balls.find((o) => o.id === b.id)!.potted)
        .sort((a, b) => a.id - b.id)
      let expect = Math.min(...s.balls.filter((b) => b.id !== 0 && !b.potted).map((b) => b.id), 99)
      for (const b of justPotted) {
        if (b.id === expect) {
          expect = Math.min(...balls.filter((o) => o.id !== 0 && !o.potted && o.id !== b.id).map((o) => o.id), 99)
        } else {
          const at = place(balls, { x: 400, y: H / 2 })
          Object.assign(b, { potted: false, x: at.x, y: at.y })
          fouls += 1
          message = `Wrong order: ball ${b.id} goes back. One extra shot.`
        }
      }
      next = lowest()
    }
  }
  return { ...s, balls, next: cfg.ordered ? next : s.next, fouls, message, moving: !still }
}

export const anyMoving = (s: Pool) => s.balls.some((b) => !b.potted && speedOf(b) > 0)
