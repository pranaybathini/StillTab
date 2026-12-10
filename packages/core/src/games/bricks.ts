/** Paddle and ball against a wall of bricks. World is 320 × 400 units, y down. Pure. */
export type Level = 'easy' | 'medium' | 'hard'
export const W = 320
export const H = 400
export const COLS = 10
export const BRICK = { w: 28, h: 12, gap: 2, top: 50, left: 6 }
export const PADDLE_Y = 380
export const PADDLE_H = 10
export const BALL_R = 5

export const CONFIG = {
  easy: { paddle: 72, speed: 220, lives: 5, rows: 4 },
  medium: { paddle: 56, speed: 270, lives: 3, rows: 5 },
  hard: { paddle: 44, speed: 320, lives: 2, rows: 6 },
} as const

export type Ball = { x: number; y: number; vx: number; vy: number; stuck: boolean }
export type Bricks = {
  paddleX: number
  paddleW: number
  ball: Ball
  bricks: boolean[]
  rows: number
  speed: number
  score: number
  lives: number
  level: number
  alive: boolean
}
export type BricksInput = { target: number | null; launch: boolean }

const wall = (rows: number) => Array<boolean>(rows * COLS).fill(true)

export const init = (level: Level): Bricks => {
  const c = CONFIG[level]
  return {
    paddleX: W / 2,
    paddleW: c.paddle,
    ball: { x: W / 2, y: PADDLE_Y - BALL_R, vx: 0, vy: 0, stuck: true },
    bricks: wall(c.rows),
    rows: c.rows,
    speed: c.speed,
    score: 0,
    lives: c.lives,
    level: 1,
    alive: true,
  }
}

export const brickRect = (i: number) => {
  const r = Math.floor(i / COLS)
  const c = i % COLS
  return { x: BRICK.left + c * (BRICK.w + BRICK.gap), y: BRICK.top + r * (BRICK.h + BRICK.gap), w: BRICK.w, h: BRICK.h, row: r }
}

const launch = (b: Ball, speed: number): Ball => ({ ...b, stuck: false, vx: speed * 0.35, vy: -speed * 0.94 })

export const step = (s: Bricks, input: BricksInput, dt: number): Bricks => {
  if (!s.alive) return s
  const half = s.paddleW / 2
  let paddleX = s.paddleX
  if (input.target !== null) paddleX = Math.min(W - half, Math.max(half, input.target))
  let ball = s.ball.stuck ? { ...s.ball, x: paddleX, y: PADDLE_Y - BALL_R } : s.ball
  if (ball.stuck) return { ...s, paddleX, ball: input.launch ? launch(ball, s.speed) : ball }

  let { bricks, score, lives, level, rows, speed } = s
  // Two small sub-steps keep a fast ball from skipping through a brick.
  for (let k = 0; k < 2; k++) {
    ball = { ...ball, x: ball.x + (ball.vx * dt) / 2, y: ball.y + (ball.vy * dt) / 2 }
    if (ball.x < BALL_R) ball = { ...ball, x: BALL_R, vx: Math.abs(ball.vx) }
    if (ball.x > W - BALL_R) ball = { ...ball, x: W - BALL_R, vx: -Math.abs(ball.vx) }
    if (ball.y < BALL_R) ball = { ...ball, y: BALL_R, vy: Math.abs(ball.vy) }
    // Paddle: where the ball lands steers it.
    if (
      ball.vy > 0 &&
      ball.y + BALL_R >= PADDLE_Y &&
      ball.y - BALL_R <= PADDLE_Y + PADDLE_H &&
      Math.abs(ball.x - paddleX) <= half + BALL_R
    ) {
      const off = Math.max(-1, Math.min(1, (ball.x - paddleX) / half))
      const ang = off * 1.05
      const sp = Math.hypot(ball.vx, ball.vy)
      ball = { ...ball, y: PADDLE_Y - BALL_R, vx: sp * Math.sin(ang), vy: -sp * Math.cos(ang) }
    }
    // Bricks.
    const hit = bricks.findIndex((alive, i) => {
      if (!alive) return false
      const r = brickRect(i)
      return ball.x + BALL_R > r.x && ball.x - BALL_R < r.x + r.w && ball.y + BALL_R > r.y && ball.y - BALL_R < r.y + r.h
    })
    if (hit >= 0) {
      const r = brickRect(hit)
      const fromSide =
        Math.min(ball.x + BALL_R - r.x, r.x + r.w - (ball.x - BALL_R)) < Math.min(ball.y + BALL_R - r.y, r.y + r.h - (ball.y - BALL_R))
      ball = fromSide ? { ...ball, vx: -ball.vx } : { ...ball, vy: -ball.vy }
      bricks = bricks.map((a, i) => (i === hit ? false : a))
      score += (rows - r.row) * 10
    }
  }
  if (ball.y - BALL_R > H) {
    lives -= 1
    ball = { x: paddleX, y: PADDLE_Y - BALL_R, vx: 0, vy: 0, stuck: true }
    if (lives <= 0) return { ...s, paddleX, ball, bricks, score, lives: 0, alive: false }
  }
  if (!bricks.some(Boolean)) {
    level += 1
    rows = Math.min(8, rows + 1)
    speed = Math.round(speed * 1.06)
    bricks = wall(rows)
    ball = { x: paddleX, y: PADDLE_Y - BALL_R, vx: 0, vy: 0, stuck: true }
    score += 100
  }
  return { ...s, paddleX, ball, bricks, score, lives, level, rows, speed }
}
