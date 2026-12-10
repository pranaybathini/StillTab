/** Hold the line against a descending formation. World is 320 × 360 units, y down. Pure: `rand` picks who fires. */
export type Level = 'easy' | 'medium' | 'hard'
export const W = 320
export const H = 360
export const SHIP = { y: 335, w: 22, h: 10, speed: 170 }
export const ALIEN = { w: 18, h: 12, dx: 26, dy: 20, cols: 8 }

export const CONFIG = {
  easy: { rows: 3, lives: 5, fire: 0.35, speed: 18, maxShots: 2 },
  medium: { rows: 4, lives: 3, fire: 0.6, speed: 26, maxShots: 3 },
  hard: { rows: 5, lives: 3, fire: 0.9, speed: 34, maxShots: 4 },
} as const

export type Alien = { col: number; row: number; alive: boolean }
export type Invaders = {
  shipX: number
  shot: { x: number; y: number } | null
  aliens: Alien[]
  offX: number
  offY: number
  dir: 1 | -1
  bombs: { x: number; y: number }[]
  lives: number
  hurt: number
  wave: number
  score: number
  alive: boolean
}
export type InvadersInput = { move: -1 | 0 | 1; fire: boolean }

const formation = (rows: number): Alien[] =>
  Array.from({ length: rows * ALIEN.cols }, (_, i) => ({ col: i % ALIEN.cols, row: Math.floor(i / ALIEN.cols), alive: true }))

export const init = (level: Level): Invaders => ({
  shipX: W / 2,
  shot: null,
  aliens: formation(CONFIG[level].rows),
  offX: 24,
  offY: 30,
  dir: 1,
  bombs: [],
  lives: CONFIG[level].lives,
  hurt: 0,
  wave: 1,
  score: 0,
  alive: true,
})

export const alienPos = (s: Invaders, a: Alien) => ({ x: s.offX + a.col * ALIEN.dx, y: s.offY + a.row * ALIEN.dy })

export const step = (s: Invaders, input: InvadersInput, dt: number, level: Level, rand: () => number): Invaders => {
  if (!s.alive) return s
  const cfg = CONFIG[level]
  const shipX = Math.min(W - SHIP.w / 2, Math.max(SHIP.w / 2, s.shipX + input.move * SHIP.speed * dt))
  let shot = s.shot ? { ...s.shot, y: s.shot.y - 330 * dt } : input.fire ? { x: shipX, y: SHIP.y - 6 } : null
  if (shot && shot.y < 0) shot = null

  let { aliens, score, wave, offX, offY, dir, lives, hurt } = s
  const living = aliens.filter((a) => a.alive)
  // The fewer left, the faster they go; each wave starts a little quicker.
  const speed = (cfg.speed + (wave - 1) * 5) * (1 + (1 - living.length / aliens.length) * 1.8)
  offX += dir * speed * dt
  const xs = living.map((a) => offX + a.col * ALIEN.dx)
  if (xs.length && ((dir === 1 && Math.max(...xs) + ALIEN.w > W - 6) || (dir === -1 && Math.min(...xs) < 6))) {
    dir = (dir * -1) as 1 | -1
    offY += 12
  }

  if (shot) {
    const hit = aliens.findIndex((a) => {
      if (!a.alive) return false
      const p = { x: offX + a.col * ALIEN.dx, y: offY + a.row * ALIEN.dy }
      return shot!.x > p.x && shot!.x < p.x + ALIEN.w && shot!.y > p.y && shot!.y < p.y + ALIEN.h
    })
    if (hit >= 0) {
      score += 10 + (aliens.length / ALIEN.cols - 1 - aliens[hit].row) * 10
      aliens = aliens.map((a, i) => (i === hit ? { ...a, alive: false } : a))
      shot = null
    }
  }

  // Bombs from the lowest alien of a random column.
  let bombs = s.bombs.map((b) => ({ ...b, y: b.y + 120 * dt })).filter((b) => b.y < H)
  if (bombs.length < cfg.maxShots && rand() < cfg.fire * dt * (1 + wave * 0.1)) {
    const cols = [...new Set(aliens.filter((a) => a.alive).map((a) => a.col))]
    if (cols.length) {
      const col = cols[Math.floor(rand() * cols.length)]
      const low = Math.max(...aliens.filter((a) => a.alive && a.col === col).map((a) => a.row))
      bombs = [...bombs, { x: offX + col * ALIEN.dx + ALIEN.w / 2, y: offY + low * ALIEN.dy + ALIEN.h }]
    }
  }
  hurt = Math.max(0, hurt - dt)
  if (hurt === 0) {
    const hitBy = bombs.findIndex((b) => b.y > SHIP.y && b.y < SHIP.y + SHIP.h && Math.abs(b.x - shipX) < SHIP.w / 2)
    if (hitBy >= 0) {
      bombs = bombs.filter((_, i) => i !== hitBy)
      lives -= 1
      hurt = 1.5
    }
  }

  const low = Math.max(-1, ...aliens.filter((a) => a.alive).map((a) => offY + a.row * ALIEN.dy + ALIEN.h))
  let alive = lives > 0 && low < SHIP.y - 4
  if (alive && !aliens.some((a) => a.alive)) {
    wave += 1
    aliens = formation(cfg.rows)
    offX = 24
    offY = Math.min(30 + (wave - 1) * 6, 60)
    dir = 1
    bombs = []
    score += 50
  }
  if (lives <= 0) alive = false
  return { ...s, shipX, shot, aliens, offX, offY, dir, bombs, lives: Math.max(0, lives), hurt, wave, score, alive }
}
