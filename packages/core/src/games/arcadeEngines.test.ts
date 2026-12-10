import { describe, expect, it } from 'vitest'
import { asteroids, bricks, dino, flap, invaders, mulberry32 } from './index'

const run = <T>(s: T, n: number, f: (s: T, i: number) => T): T => {
  for (let i = 0; i < n; i++) s = f(s, i)
  return s
}
const DT = 1 / 60

describe('dino', () => {
  const idle = { jump: false, duck: false }
  it('starts alive, grounded and faster on harder levels', () => {
    for (const l of ['easy', 'medium', 'hard'] as const) expect(dino.init(l)).toMatchObject({ alive: true, y: 0, score: 0 })
    expect(dino.CONFIG.hard.speed).toBeGreaterThan(dino.CONFIG.easy.speed)
    expect(dino.CONFIG.hard.birds).toBeGreaterThan(dino.CONFIG.easy.birds)
  })
  it('jumps once from the ground, not in mid-air, and lands', () => {
    let s = dino.step(dino.init('easy'), { jump: true, duck: false }, DT, 'easy', mulberry32(1))
    expect(s.y).toBeGreaterThan(0)
    const vy = s.vy
    s = dino.step(s, { jump: true, duck: false }, DT, 'easy', mulberry32(1))
    expect(s.vy).toBeLessThan(vy)
    s = run(s, 90, (x) => ({ ...dino.step(x, idle, DT, 'easy', mulberry32(2)), obstacles: [] }))
    expect(s.y).toBe(0)
  })
  it('dies on a cactus, scores by distance', () => {
    const s = { ...dino.init('easy'), obstacles: [{ x: dino.PLAYER.x, w: 20, h: 40, y: 0, kind: 'cactus' as const }], wait: 9 }
    expect(dino.step(s, idle, DT, 'easy', mulberry32(1)).alive).toBe(false)
    const far = run({ ...dino.init('easy'), wait: 99 }, 120, (x) => dino.step(x, idle, DT, 'easy', mulberry32(1)))
    expect(far.score).toBeGreaterThan(40)
  })
  it('ducks under a high bird but is hit standing', () => {
    const bird = { x: dino.PLAYER.x, w: 28, h: 16, y: 22, kind: 'bird' as const }
    const base = { ...dino.init('hard'), obstacles: [bird], wait: 9 }
    expect(dino.step(base, { jump: false, duck: false }, DT, 'hard', mulberry32(1)).alive).toBe(false)
    expect(dino.step(base, { jump: false, duck: true }, DT, 'hard', mulberry32(1)).alive).toBe(true)
  })
  it('is the same run for the same seed', () => {
    const play = () =>
      run(dino.init('medium'), 600, (x, i) =>
        dino.step(x, { jump: i % 70 === 0, duck: false }, DT, 'medium', (x as never as { r: () => number }).r ?? mulberry32(7)),
      )
    expect(play().score).toBe(play().score)
  })
})

describe('flap', () => {
  it('waits for the first flap, then falls', () => {
    const s0 = flap.init()
    expect(flap.step(s0, false, DT, 'easy', mulberry32(1))).toEqual(s0)
    const s1 = flap.step(s0, true, DT, 'easy', mulberry32(1))
    expect(s1.started).toBe(true)
    expect(s1.vy).toBeLessThan(0)
    const fall = run(s1, 120, (x) => flap.step(x, false, DT, 'easy', mulberry32(1)))
    expect(fall.alive).toBe(false)
  })
  it('scores for each pipe passed and dies on a pipe', () => {
    const base = { ...flap.init(), started: true, y: 200 }
    const pipe = { x: flap.BIRD.x - flap.PIPE_W / 2 - 1, gapY: 200, passed: false }
    const s = flap.step({ ...base, pipes: [pipe] }, false, DT, 'easy', mulberry32(1))
    expect(s.score).toBe(1)
    const wall = flap.step({ ...base, pipes: [{ x: flap.BIRD.x - 10, gapY: 380, passed: false }] }, false, DT, 'easy', mulberry32(1))
    expect(wall.alive).toBe(false)
  })
  it('narrower gaps and faster pipes on harder levels', () => {
    expect(flap.CONFIG.hard.gap).toBeLessThan(flap.CONFIG.easy.gap)
    expect(flap.CONFIG.hard.speed).toBeGreaterThan(flap.CONFIG.easy.speed)
  })
  it('always leaves a gap that fits on screen', () => {
    for (const l of ['easy', 'medium', 'hard'] as const) {
      const rand = mulberry32(5)
      const s = run({ ...flap.init(), started: true, y: 220 }, 3000, (x) => ({
        ...flap.step(x, x.vy > 120, DT, l, rand),
        alive: true,
        y: 220,
      }))
      for (const p of s.pipes) {
        expect(p.gapY - flap.CONFIG[l].gap / 2).toBeGreaterThanOrEqual(0)
        expect(p.gapY + flap.CONFIG[l].gap / 2).toBeLessThanOrEqual(flap.GROUND)
      }
    }
  })
})

describe('bricks', () => {
  const free = { target: null, launch: false }
  it('holds the ball on the paddle until launched', () => {
    const s = bricks.step(bricks.init('medium'), { target: 100, launch: false }, DT)
    expect(s.ball.stuck).toBe(true)
    expect(s.ball.x).toBe(s.paddleX)
    expect(bricks.step(s, { target: null, launch: true }, DT).ball.stuck).toBe(false)
  })
  it('breaks a brick, scores more for upper rows, and keeps the paddle on screen', () => {
    let s = bricks.init('medium')
    const i = 0
    const r = bricks.brickRect(i)
    // Only this brick and one far corner are left, so the ball meets nothing else on the way.
    s = {
      ...s,
      bricks: s.bricks.map((_, k) => k === i || k === s.bricks.length - 1),
      ball: { x: r.x + 5, y: r.y + r.h + 7, vx: 0, vy: -300, stuck: false },
    }
    s = bricks.step(s, free, DT)
    expect(s.bricks[i]).toBe(false)
    expect(s.score).toBe(50)
    expect(s.ball.vy).toBeGreaterThan(0)
    expect(bricks.step(bricks.init('easy'), { target: -999, launch: false }, DT).paddleX).toBeGreaterThanOrEqual(
      bricks.CONFIG.easy.paddle / 2,
    )
  })
  it('bounces off the paddle toward the side it hit', () => {
    const s0 = bricks.init('medium')
    const s = bricks.step({ ...s0, ball: { x: s0.paddleX + 20, y: bricks.PADDLE_Y - 4, vx: 0, vy: 200, stuck: false } }, free, DT)
    expect(s.ball.vy).toBeLessThan(0)
    expect(s.ball.vx).toBeGreaterThan(0)
  })
  it('loses a life when the ball drops, and ends at none', () => {
    let s = bricks.init('hard')
    s = bricks.step({ ...s, ball: { x: 50, y: bricks.H + 20, vx: 0, vy: 100, stuck: false } }, free, DT)
    expect(s.lives).toBe(1)
    expect(s.ball.stuck).toBe(true)
    s = bricks.step({ ...s, ball: { x: 50, y: bricks.H + 20, vx: 0, vy: 100, stuck: false } }, free, DT)
    expect(s.alive).toBe(false)
  })
  it('clears the wall into a faster, taller next level', () => {
    const s0 = bricks.init('easy')
    const i = 3
    const r = bricks.brickRect(i)
    const last = { ...s0, bricks: s0.bricks.map((_, k) => k === i), ball: { x: r.x + 5, y: r.y + r.h + 7, vx: 0, vy: -300, stuck: false } }
    const s = bricks.step(last, free, DT)
    expect(s.level).toBe(2)
    expect(s.rows).toBe(s0.rows + 1)
    expect(s.speed).toBeGreaterThan(s0.speed)
    expect(s.bricks.every(Boolean)).toBe(true)
  })
})

describe('invaders', () => {
  const rand = mulberry32(3)
  const idle = { move: 0 as const, fire: false }
  it('shoots an alien and scores more for the back rows', () => {
    const s0 = invaders.init('medium')
    const a = s0.aliens.find((x) => x.row === 0)!
    const p = invaders.alienPos(s0, a)
    const s = invaders.step({ ...s0, shot: { x: p.x + 5, y: p.y + 6 } }, idle, DT, 'medium', rand)
    expect(s.aliens.filter((x) => x.alive)).toHaveLength(s0.aliens.length - 1)
    expect(s.score).toBeGreaterThan(10)
    expect(s.shot).toBeNull()
  })
  it('loses a life to a bomb, then is briefly safe', () => {
    const s0 = invaders.init('medium')
    const s = invaders.step({ ...s0, bombs: [{ x: s0.shipX, y: invaders.SHIP.y + 2 }] }, idle, DT, 'medium', mulberry32(9))
    expect(s.lives).toBe(s0.lives - 1)
    expect(s.hurt).toBeGreaterThan(1)
    const again = invaders.step({ ...s, bombs: [{ x: s.shipX, y: invaders.SHIP.y + 2 }] }, idle, DT, 'medium', mulberry32(9))
    expect(again.lives).toBe(s.lives)
  })
  it('ends when the formation lands, and starts a faster wave when cleared', () => {
    const s0 = invaders.init('easy')
    expect(invaders.step({ ...s0, offY: 400 }, idle, DT, 'easy', rand).alive).toBe(false)
    const lone = { ...s0, aliens: s0.aliens.map((a, i) => ({ ...a, alive: i === 0 })) }
    const p = invaders.alienPos(lone, lone.aliens[0])
    const next = invaders.step({ ...lone, shot: { x: p.x + 5, y: p.y + 6 } }, idle, DT, 'easy', rand)
    expect(next.wave).toBe(2)
    expect(next.aliens.every((a) => a.alive)).toBe(true)
  })
  it('turns the formation round at the edge and keeps the ship on screen', () => {
    const s0 = invaders.init('hard')
    const s = invaders.step({ ...s0, offX: 400 }, idle, DT, 'hard', rand)
    expect(s.dir).toBe(-1)
    expect(s.offY).toBeGreaterThan(s0.offY)
    expect(invaders.step({ ...s0, shipX: 0 }, { move: -1, fire: false }, DT, 'hard', rand).shipX).toBeGreaterThan(0)
  })
  it('gets harder by level', () => {
    expect(invaders.CONFIG.hard.rows).toBeGreaterThan(invaders.CONFIG.easy.rows)
    expect(invaders.CONFIG.hard.fire).toBeGreaterThan(invaders.CONFIG.easy.fire)
  })
})

describe('asteroids', () => {
  const idle = { rot: 0 as const, thrust: false, fire: false }
  it('wraps the ship and bullets around the field', () => {
    const s0 = asteroids.init('medium', mulberry32(1))
    const s = asteroids.step({ ...s0, rocks: [], ship: { ...s0.ship, x: 399, vx: 200 } }, idle, 0.05, 'medium', mulberry32(1))
    expect(s.ship.x).toBeLessThan(50)
  })
  it('splits a rock when shot and scores by size', () => {
    const s0 = asteroids.init('medium', mulberry32(1))
    const rock = { x: 100, y: 100, vx: 0, vy: 0, size: 3 as const }
    const s = asteroids.step(
      { ...s0, rocks: [rock], bullets: [{ x: 100, y: 100, vx: 0, vy: 0, life: 1 }] },
      idle,
      DT,
      'medium',
      mulberry32(2),
    )
    expect(s.rocks).toHaveLength(2)
    expect(s.rocks.every((r) => r.size === 2)).toBe(true)
    expect(s.score).toBe(20)
    expect(s.bullets).toHaveLength(0)
  })
  it('costs a life on a hit, then protects the ship while it respawns', () => {
    const s0 = asteroids.init('medium', mulberry32(1))
    const onShip = { x: s0.ship.x, y: s0.ship.y, vx: 0, vy: 0, size: 2 as const }
    const hit = asteroids.step({ ...s0, safe: 0, rocks: [onShip] }, idle, DT, 'medium', mulberry32(2))
    expect(hit.lives).toBe(s0.lives - 1)
    expect(hit.safe).toBeGreaterThan(0)
    const safe = asteroids.step({ ...s0, safe: 1, rocks: [onShip] }, idle, DT, 'medium', mulberry32(2))
    expect(safe.lives).toBe(s0.lives)
  })
  it('ends with no lives and sends a bigger wave when cleared', () => {
    const s0 = asteroids.init('easy', mulberry32(1))
    const dead = asteroids.step(
      { ...s0, safe: 0, lives: 1, rocks: [{ x: s0.ship.x, y: s0.ship.y, vx: 0, vy: 0, size: 1 }] },
      idle,
      DT,
      'easy',
      mulberry32(2),
    )
    expect(dead.alive).toBe(false)
    const cleared = asteroids.step({ ...s0, rocks: [] }, idle, DT, 'easy', mulberry32(2))
    expect(cleared.wave).toBe(2)
    expect(cleared.rocks.length).toBe(asteroids.CONFIG.easy.rocks + 1)
  })
  it('rotates, thrusts and fires with a cooldown', () => {
    const s0 = { ...asteroids.init('medium', mulberry32(1)), rocks: [] as asteroids.Rock[] }
    const t = asteroids.step(s0, { rot: 1, thrust: true, fire: true }, DT, 'medium', mulberry32(2))
    expect(t.ship.a).toBeGreaterThan(s0.ship.a)
    expect(Math.hypot(t.ship.vx, t.ship.vy)).toBeGreaterThan(0)
    expect(t.bullets).toHaveLength(1)
    expect(asteroids.step(t, { rot: 0, thrust: false, fire: true }, DT, 'medium', mulberry32(2)).bullets).toHaveLength(1)
  })
  it('is harder by level', () => {
    expect(asteroids.CONFIG.hard.rocks).toBeGreaterThan(asteroids.CONFIG.easy.rocks)
    expect(asteroids.CONFIG.hard.speed).toBeGreaterThan(asteroids.CONFIG.easy.speed)
  })
})
