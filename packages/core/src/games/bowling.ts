/**
 * Ten-pin bowling. The lane runs up the screen. Pure physics for one roll, plus the real ten-frame scoring (strikes, spares,
 * and the bonus rolls in the tenth frame). Hard adds a hook that curves the ball; easy has larger pins.
 */
import { applyFriction, collidePair, settled, type Ball } from './physics'

export type Level = 'easy' | 'medium' | 'hard'
export const W = 220
export const H = 560
export const LANE = { x0: 30, x1: 190 }
export const BALL_START = { x: W / 2, y: H - 36 }
export const BALL_R = 11
export const CONFIG = {
  easy: { pinR: 7.5, hook: 0, guide: true },
  medium: { pinR: 6.5, hook: 0, guide: false },
  hard: { pinR: 5.8, hook: 60, guide: false },
} as const

export type Pin = Ball & { id: number; hx: number; hy: number; down: boolean }
export type Roll = { ball: Ball & { gutter: boolean; ax: number }; pins: Pin[]; clock: number; over: boolean }

const pinSpots = (): { x: number; y: number }[] => {
  const out: { x: number; y: number }[] = []
  const d = 21
  for (let row = 0; row < 4; row++) for (let k = 0; k <= row; k++) out.push({ x: W / 2 + (k - row / 2) * d, y: 70 + row * d * 0.87 })
  return out
}

/** A fresh rack. `standing` lists the pin numbers (0-9) still up for a second roll. */
export const rack = (level: Level, standing?: readonly number[]): Pin[] =>
  pinSpots().flatMap((p, id) =>
    standing && !standing.includes(id)
      ? []
      : [{ id, x: p.x, y: p.y, hx: p.x, hy: p.y, vx: 0, vy: 0, r: CONFIG[level].pinR, m: 1, down: false }],
  )

export const newRoll = (level: Level, standing?: readonly number[]): Roll => ({
  ball: { x: BALL_START.x, y: BALL_START.y, vx: 0, vy: 0, r: BALL_R, m: 4, gutter: false, ax: 0 },
  pins: rack(level, standing),
  clock: 0,
  over: false,
})

/** Send the ball: `x` is where it starts across the lane, `angle` is measured from straight ahead (radians), power 0..1. */
export const launch = (r: Roll, x: number, angle: number, power: number, level: Level, rand: () => number): Roll => {
  const sp = 330 + Math.max(0, Math.min(1, power)) * 330
  const hook = CONFIG[level].hook
  return {
    ...r,
    ball: {
      ...r.ball,
      x: Math.max(LANE.x0 + BALL_R, Math.min(LANE.x1 - BALL_R, x)),
      vx: Math.sin(angle) * sp,
      vy: -Math.cos(angle) * sp,
      ax: hook ? (rand() * 2 - 1) * hook : 0,
    },
  }
}

export const step = (r: Roll, dt: number): Roll => {
  if (r.over) return r
  const ball = { ...r.ball }
  const pins = r.pins.map((p) => ({ ...p }))
  const subs = 4
  for (let n = 0; n < subs; n++) {
    const h = dt / subs
    ball.vx += ball.ax * h
    ball.x += ball.vx * h
    ball.y += ball.vy * h
    if (!ball.gutter && (ball.x - ball.r * 0.4 < LANE.x0 || ball.x + ball.r * 0.4 > LANE.x1)) {
      ball.gutter = true
      ball.vx = 0
      ball.ax = 0
      ball.x = ball.x < W / 2 ? LANE.x0 - 8 : LANE.x1 + 8
    }
    for (const p of pins) {
      p.x += p.vx * h
      p.y += p.vy * h
      applyFriction(p, h, 2.2, 5)
      if (Math.hypot(p.x - p.hx, p.y - p.hy) > 5) p.down = true
    }
    if (!ball.gutter) for (const p of pins) collidePair(ball, p, 0.7)
    for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) collidePair(pins[i], pins[j], 0.7)
    // Pins knocked off the lane (into the gutter or the pit) are done.
    for (const p of pins) if (p.x < LANE.x0 - 14 || p.x > LANE.x1 + 14 || p.y < 30) p.down = true
  }
  const clock = r.clock + dt
  const gone = ball.y < 20
  const over = (gone || settled([ball], 3)) && settled(pins, 5) ? true : clock > 9
  return { ball, pins, clock, over }
}

export const knocked = (r: Roll): number[] => r.pins.filter((p) => p.down).map((p) => p.id)

/* ---------- ten-frame scoring ---------- */

export type FrameScore = { rolls: number[]; total: number | null }
export const scoreFrames = (rolls: readonly number[]): { frames: FrameScore[]; total: number } => {
  const frames: FrameScore[] = []
  let i = 0
  let running = 0
  for (let f = 0; f < 10; f++) {
    if (f < 9) {
      if (rolls[i] === undefined) break
      if (rolls[i] === 10) {
        const bonus = rolls[i + 1] !== undefined && rolls[i + 2] !== undefined ? rolls[i + 1] + rolls[i + 2] : null
        if (bonus !== null) running += 10 + bonus
        frames.push({ rolls: [10], total: bonus === null ? null : running })
        i += 1
      } else {
        if (rolls[i + 1] === undefined) {
          frames.push({ rolls: [rolls[i]], total: null })
          break
        }
        const sum = rolls[i] + rolls[i + 1]
        const bonus = sum === 10 ? (rolls[i + 2] !== undefined ? rolls[i + 2] : null) : 0
        if (bonus !== null) running += sum + bonus
        frames.push({ rolls: [rolls[i], rolls[i + 1]], total: bonus === null ? null : running })
        i += 2
      }
    } else {
      const rest = rolls.slice(i, i + 3)
      if (!rest.length) break
      const need = rest[0] === 10 || (rest.length > 1 && rest[0] + rest[1] === 10) ? 3 : 2
      const complete = rest.length >= need
      if (complete) running += rest.slice(0, need).reduce((a, b) => a + b, 0)
      frames.push({ rolls: rest.slice(0, need), total: complete ? running : null })
    }
  }
  return { frames, total: running }
}

/** What happens next: which frame, whether the game is over, and which pins are standing for the coming roll. */
export const position = (rolls: readonly number[]): { frame: number; done: boolean; standing: number | 'all'; rollIn: number } => {
  let i = 0
  for (let f = 0; f < 9; f++) {
    if (rolls[i] === undefined) return { frame: f, done: false, standing: 'all', rollIn: 0 }
    if (rolls[i] === 10) {
      i += 1
      continue
    }
    if (rolls[i + 1] === undefined) return { frame: f, done: false, standing: 10 - rolls[i], rollIn: 1 }
    i += 2
  }
  const [a, b, c] = [rolls[i], rolls[i + 1], rolls[i + 2]]
  if (a === undefined) return { frame: 9, done: false, standing: 'all', rollIn: 0 }
  if (b === undefined) return { frame: 9, done: false, standing: a === 10 ? 'all' : 10 - a, rollIn: 1 }
  if (a === 10) {
    if (c === undefined) return { frame: 9, done: false, standing: b === 10 ? 'all' : 10 - b, rollIn: 2 }
    return { frame: 9, done: true, standing: 'all', rollIn: 3 }
  }
  if (a + b === 10)
    return c === undefined ? { frame: 9, done: false, standing: 'all', rollIn: 2 } : { frame: 9, done: true, standing: 'all', rollIn: 3 }
  return { frame: 9, done: true, standing: 'all', rollIn: 2 }
}
