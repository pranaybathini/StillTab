/** Small shared 2D physics for the aim-and-shoot games (pool, bowling, mini golf): circles, walls and friction. */
export type Ball = { x: number; y: number; vx: number; vy: number; r: number; m?: number }
export type Rect = { x: number; y: number; w: number; h: number }

export const speedOf = (b: Pick<Ball, 'vx' | 'vy'>) => Math.hypot(b.vx, b.vy)
export const settled = (balls: readonly Pick<Ball, 'vx' | 'vy'>[], eps = 4) => balls.every((b) => speedOf(b) < eps)

/** Slows a ball with exponential drag (`k` per second) and stops it once it is crawling. */
export const applyFriction = (b: Ball, dt: number, k: number, stopBelow = 4) => {
  const f = Math.exp(-k * dt)
  b.vx *= f
  b.vy *= f
  if (speedOf(b) < stopBelow) {
    b.vx = 0
    b.vy = 0
  }
}

/** Elastic collision between two circles (mass defaults to 1), with the overlap pushed apart. True if they were touching. */
export const collidePair = (a: Ball, b: Ball, restitution = 0.96): boolean => {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const dist = Math.hypot(dx, dy)
  const min = a.r + b.r
  if (dist >= min || dist === 0) return false
  const nx = dx / dist
  const ny = dy / dist
  const ma = a.m ?? 1
  const mb = b.m ?? 1
  const push = min - dist
  a.x -= nx * push * (mb / (ma + mb))
  a.y -= ny * push * (mb / (ma + mb))
  b.x += nx * push * (ma / (ma + mb))
  b.y += ny * push * (ma / (ma + mb))
  const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
  if (rel > 0) return true // already separating
  const j = (-(1 + restitution) * rel) / (1 / ma + 1 / mb)
  a.vx -= (j / ma) * nx
  a.vy -= (j / ma) * ny
  b.vx += (j / mb) * nx
  b.vy += (j / mb) * ny
  return true
}

/** Keeps a ball inside a box, bouncing off the sides. Returns true if it hit a wall. */
export const bounceInBox = (b: Ball, box: { x0: number; y0: number; x1: number; y1: number }, restitution = 0.8): boolean => {
  let hit = false
  if (b.x - b.r < box.x0) {
    b.x = box.x0 + b.r
    b.vx = Math.abs(b.vx) * restitution
    hit = true
  }
  if (b.x + b.r > box.x1) {
    b.x = box.x1 - b.r
    b.vx = -Math.abs(b.vx) * restitution
    hit = true
  }
  if (b.y - b.r < box.y0) {
    b.y = box.y0 + b.r
    b.vy = Math.abs(b.vy) * restitution
    hit = true
  }
  if (b.y + b.r > box.y1) {
    b.y = box.y1 - b.r
    b.vy = -Math.abs(b.vy) * restitution
    hit = true
  }
  return hit
}

/** Circle against a rectangle: pushes the circle out and reflects its velocity. True if they were touching. */
export const collideRect = (b: Ball, r: Rect, restitution = 0.8): boolean => {
  const cx = Math.max(r.x, Math.min(b.x, r.x + r.w))
  const cy = Math.max(r.y, Math.min(b.y, r.y + r.h))
  let dx = b.x - cx
  let dy = b.y - cy
  const d = Math.hypot(dx, dy)
  if (d >= b.r) return false
  if (d === 0) {
    // The centre is inside the rectangle: leave by the nearest side.
    const left = b.x - r.x
    const right = r.x + r.w - b.x
    const top = b.y - r.y
    const bottom = r.y + r.h - b.y
    const m = Math.min(left, right, top, bottom)
    dx = m === left ? -1 : m === right ? 1 : 0
    dy = m === top ? -1 : m === bottom ? 1 : 0
    b.x += dx * (m + b.r)
    b.y += dy * (m + b.r)
  } else {
    dx /= d
    dy /= d
    b.x = cx + dx * b.r
    b.y = cy + dy * b.r
  }
  const vn = b.vx * dx + b.vy * dy
  if (vn < 0) {
    b.vx -= (1 + restitution) * vn * dx
    b.vy -= (1 + restitution) * vn * dy
  }
  return true
}
