/** Sky hop: bounce up an endless tower of platforms. Height is measured upwards from 0; the camera never moves down. */
export type Level = 'easy' | 'medium' | 'hard'
export const W = 320
export const H = 520
export const GRAVITY = 1100
export const PLAYER_W = 30
export const PLAYER_H = 30
export const CONFIG = {
  easy: { jump: 680, gapMin: 50, gapMax: 105, width: [78, 104], moving: 0, breaking: 0, spring: 0.09 },
  medium: { jump: 640, gapMin: 62, gapMax: 128, width: [64, 90], moving: 0.14, breaking: 0.1, spring: 0.06 },
  hard: { jump: 620, gapMin: 74, gapMax: 138, width: [52, 74], moving: 0.28, breaking: 0.22, spring: 0.04 },
} as const

export type Platform = {
  id: number
  x: number
  h: number
  w: number
  kind: 'solid' | 'move' | 'break'
  dx: number
  spring: boolean
  broken: boolean
}
export type Hop = {
  x: number
  h: number
  vy: number
  cam: number
  best: number
  platforms: Platform[]
  top: number
  nextId: number
  alive: boolean
  facing: 1 | -1
  level: Level
}

const makePlatform = (s: { top: number; nextId: number }, level: Level, rand: () => number): Platform => {
  const c = CONFIG[level]
  const h = s.top + c.gapMin + rand() * (c.gapMax - c.gapMin)
  const w = c.width[0] + rand() * (c.width[1] - c.width[0])
  const roll = rand()
  const kind = roll < c.breaking ? 'break' : roll < c.breaking + c.moving ? 'move' : 'solid'
  return {
    id: s.nextId,
    x: rand() * (W - w),
    h,
    w,
    kind,
    dx: kind === 'move' ? (rand() < 0.5 ? -1 : 1) * (50 + rand() * 40) : 0,
    spring: kind === 'solid' && rand() < c.spring,
    broken: false,
  }
}

const fillUp = (s: Hop, rand: () => number): Hop => {
  const platforms = [...s.platforms]
  let { top, nextId } = s
  while (top < s.cam + H + 200) {
    const p = makePlatform({ top, nextId }, s.level, rand)
    platforms.push(p)
    top = p.h
    nextId += 1
  }
  return { ...s, platforms: platforms.filter((p) => p.h > s.cam - 80), top, nextId }
}

export const init = (level: Level, rand: () => number): Hop => {
  const ground: Platform = { id: 0, x: 0, h: 20, w: W, kind: 'solid', dx: 0, spring: false, broken: false }
  return fillUp(
    {
      x: W / 2 - PLAYER_W / 2,
      h: 20,
      vy: CONFIG[level].jump,
      cam: 0,
      best: 0,
      platforms: [ground],
      top: 20,
      nextId: 1,
      alive: true,
      facing: 1,
      level,
    },
    rand,
  )
}

export const score = (s: Hop) => Math.max(0, Math.floor(s.best - 20))

/** `dir` is -1, 0 or 1. The tower wraps left to right like the classic. */
export const step = (s: Hop, dir: number, dt: number, rand: () => number): Hop => {
  if (!s.alive) return s
  const c = CONFIG[s.level]
  let { x, h, vy } = s
  const platforms = s.platforms.map((p) => ({ ...p }))
  for (const p of platforms) {
    if (p.kind !== 'move') continue
    p.x += p.dx * dt
    if (p.x < 0 || p.x + p.w > W) {
      p.dx = -p.dx
      p.x = Math.max(0, Math.min(W - p.w, p.x))
    }
  }
  const before = h
  x += dir * 270 * dt
  x = x < -PLAYER_W ? W : x > W ? -PLAYER_W : x
  vy -= GRAVITY * dt
  h += vy * dt
  if (vy < 0) {
    for (const p of platforms) {
      if (p.broken) continue
      if (before >= p.h && h <= p.h && x + PLAYER_W * 0.8 > p.x && x + PLAYER_W * 0.2 < p.x + p.w) {
        if (p.kind === 'break') {
          p.broken = true
          continue
        }
        h = p.h
        vy = p.spring ? c.jump * 1.6 : c.jump
        break
      }
    }
  }
  const best = Math.max(s.best, h)
  const cam = Math.max(s.cam, h - H * 0.55)
  const alive = h > cam - 30
  return fillUp({ ...s, x, h, vy, platforms, best, cam, alive, facing: dir ? (dir > 0 ? 1 : -1) : s.facing }, rand)
}
