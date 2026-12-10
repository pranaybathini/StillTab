import { describe, expect, it } from 'vitest'
import { bowling, cross, golf, hop, physics, pool } from './index'
import { mulberry32 } from './seed'

const run = <T>(s: T, f: (s: T) => T, until: (s: T) => boolean, max = 2000): T => {
  for (let i = 0; i < max && !until(s); i++) s = f(s)
  return s
}

describe('physics', () => {
  it('conserves momentum in an equal-mass collision and separates overlap', () => {
    const a = { x: 0, y: 0, vx: 100, vy: 0, r: 5 }
    const b = { x: 9, y: 0, vx: 0, vy: 0, r: 5 }
    expect(physics.collidePair(a, b, 1)).toBe(true)
    expect(a.vx + b.vx).toBeCloseTo(100)
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThanOrEqual(10 - 1e-9)
    expect(b.vx).toBeGreaterThan(a.vx)
  })
  it('bounces off walls and rectangles, and stops under friction', () => {
    const ball = { x: 99, y: 50, vx: 80, vy: 0, r: 4 }
    physics.bounceInBox(ball, { x0: 0, y0: 0, x1: 100, y1: 100 }, 1)
    expect(ball.vx).toBeLessThan(0)
    const b2 = { x: 8, y: 50, vx: 50, vy: 0, r: 4 }
    expect(physics.collideRect(b2, { x: 10, y: 0, w: 20, h: 100 }, 1)).toBe(true)
    expect(b2.vx).toBeLessThan(0)
    const b3 = { x: 0, y: 0, vx: 100, vy: 0, r: 1 }
    for (let i = 0; i < 600; i++) physics.applyFriction(b3, 1 / 60, 1)
    expect(physics.speedOf(b3)).toBe(0)
  })
})

describe('pool', () => {
  it('racks the right number of balls per level, and harder levels are smaller-pocketed', () => {
    for (const l of ['easy', 'medium', 'hard'] as const) expect(pool.init(l, mulberry32(1)).balls).toHaveLength(pool.CONFIG[l].balls + 1)
    expect(pool.CONFIG.hard.pocket).toBeLessThan(pool.CONFIG.easy.pocket)
    expect(pool.CONFIG.hard.ordered).toBe(true)
  })
  it('a shot moves, then settles, and counts one shot', () => {
    let s = pool.init('easy', mulberry32(2))
    s = pool.shoot(s, 0, 0.7)
    expect(s.shots).toBe(1)
    expect(s.moving).toBe(true)
    s = run(
      s,
      (x) => pool.step(x, 1 / 60, 'easy'),
      (x) => !x.moving,
    )
    expect(s.moving).toBe(false)
    expect(pool.shoot({ ...s, moving: true }, 0, 1).shots).toBe(1)
  })
  it('potting an object ball removes it; scratching costs a shot and returns the cue ball', () => {
    let s = pool.init('easy', mulberry32(3))
    const target = s.balls.find((b) => b.id !== 0)!
    target.x = pool.BOX.x1 - 30
    target.y = pool.BOX.y0 + 12
    // fire the cue ball at nothing: instead roll the target into the corner directly
    target.vx = 300
    target.vy = -120
    s = { ...s, moving: true }
    s = run(
      s,
      (x) => pool.step(x, 1 / 60, 'easy'),
      (x) => !x.moving,
    )
    expect(s.balls.find((b) => b.id === target.id)!.potted).toBe(true)
    expect(pool.remaining(s)).toBe(pool.CONFIG.easy.balls - 1)

    let t = pool.init('easy', mulberry32(3))
    const c = pool.cue(t)
    c.x = pool.BOX.x0 + 20
    c.y = pool.BOX.y0 + 20
    c.vx = -300
    c.vy = -300
    t = { ...t, moving: true }
    t = run(
      t,
      (x) => pool.step(x, 1 / 60, 'easy'),
      (x) => !x.moving,
    )
    expect(t.fouls).toBe(1)
    expect(pool.cue(t).potted).toBe(false)
  })
  it('on hard, the wrong ball goes back and costs a shot', () => {
    let s = pool.init('hard', mulberry32(4))
    const wrong = s.balls.filter((b) => b.id !== 0).sort((a, b) => b.id - a.id)[0]
    wrong.x = pool.BOX.x1 - 22
    wrong.y = pool.BOX.y1 - 22
    wrong.vx = 200
    wrong.vy = 200
    s = { ...s, moving: true }
    s = run(
      s,
      (x) => pool.step(x, 1 / 60, 'hard'),
      (x) => !x.moving,
    )
    expect(s.balls.find((b) => b.id === wrong.id)!.potted).toBe(false)
    expect(s.fouls).toBe(1)
  })
  it('wins when all object balls are gone and loses past the shot cap', () => {
    const s = pool.init('easy', mulberry32(5))
    expect(pool.won({ ...s, balls: s.balls.map((b) => ({ ...b, potted: b.id !== 0 })) })).toBe(true)
    expect(pool.lost({ ...s, shots: pool.CONFIG.easy.cap }, 'easy')).toBe(true)
  })
})

describe('bowling scoring', () => {
  const total = (r: number[]) => bowling.scoreFrames(r).total
  it('scores a perfect game, a gutter game and an all-spares game', () => {
    expect(total(Array(12).fill(10))).toBe(300)
    expect(total(Array(20).fill(0))).toBe(0)
    expect(total(Array(21).fill(5))).toBe(150)
  })
  it('adds strike and spare bonuses, and holds an open frame back until known', () => {
    expect(total([10, 3, 4, 0, 0])).toBe(24)
    expect(total([7, 3, 5, 0])).toBe(20)
    const f = bowling.scoreFrames([10, 10]).frames
    expect(f[0].total).toBeNull()
  })
  it('scores the tenth frame with bonus rolls', () => {
    const r = [...Array(18).fill(0), 10, 10, 10]
    expect(total(r)).toBe(30)
    expect(total([...Array(18).fill(0), 4, 6, 7])).toBe(17)
  })
  it('tracks the position: which frame, standing pins, and when it is over', () => {
    expect(bowling.position([])).toMatchObject({ frame: 0, standing: 'all', done: false })
    expect(bowling.position([3])).toMatchObject({ frame: 0, standing: 7, rollIn: 1 })
    expect(bowling.position([10])).toMatchObject({ frame: 1, standing: 'all' })
    expect(bowling.position(Array(18).fill(0)).frame).toBe(9)
    expect(bowling.position([...Array(18).fill(0), 10, 10, 10]).done).toBe(true)
    expect(bowling.position([...Array(18).fill(0), 3, 4]).done).toBe(true)
    expect(bowling.position([...Array(18).fill(0), 3, 7]).done).toBe(false)
    expect(bowling.position([...Array(18).fill(0), 10, 4]).standing).toBe(6)
  })
})

describe('bowling physics', () => {
  const roll = (angle: number, x = bowling.W / 2) => {
    let r = bowling.launch(bowling.newRoll('medium'), x, angle, 0.8, 'medium', mulberry32(1))
    r = run(
      r,
      (s) => bowling.step(s, 1 / 60),
      (s) => s.over,
      1000,
    )
    return r
  }
  it('a ball down the middle knocks pins; a ball into the gutter knocks none', () => {
    expect(bowling.knocked(roll(0)).length).toBeGreaterThan(3)
    const g = roll(0.5, bowling.LANE.x0 + 14)
    expect(bowling.knocked(g)).toHaveLength(0)
    expect(g.ball.gutter).toBe(true)
  })
  it('every roll ends, and hook only appears on hard', () => {
    expect(roll(0).over).toBe(true)
    expect(bowling.CONFIG.easy.hook).toBe(0)
    expect(bowling.CONFIG.hard.hook).toBeGreaterThan(0)
    expect(bowling.CONFIG.easy.pinR).toBeGreaterThan(bowling.CONFIG.hard.pinR)
  })
})

describe('mini golf', () => {
  it('has more holes and tighter cups on harder levels, and every hole is open for the ball', () => {
    expect(golf.holeCount('easy')).toBeLessThan(golf.holeCount('hard'))
    expect(golf.CONFIG.hard.cup).toBeLessThan(golf.CONFIG.easy.cup)
    for (const h of golf.HOLES) {
      expect(h.walls.some((w) => h.start.x > w.x && h.start.x < w.x + w.w && h.start.y > w.y && h.start.y < w.y + w.h)).toBe(false)
      expect(h.walls.some((w) => h.cup.x > w.x && h.cup.x < w.x + w.w && h.cup.y > w.y && h.cup.y < w.y + w.h)).toBe(false)
    }
  })
  it('sinks a straight putt on the first hole in one stroke at the right power', () => {
    let g = golf.shoot(golf.init('easy'), 0, 0.9)
    g = run(
      g,
      (x) => golf.step(x, 1 / 60),
      (x) => x.sunk || !x.moving,
    )
    expect(g.sunk).toBe(true)
    expect(golf.total(g)).toBe(1)
  })
  it('a ball stops, bounces off walls and cannot leave the course', () => {
    let g = golf.shoot(golf.init('medium'), -Math.PI / 2, 1)
    g = run(
      g,
      (x) => golf.step(x, 1 / 60),
      (x) => !x.moving && !x.sunk,
      3000,
    )
    expect(g.ball.y).toBeGreaterThanOrEqual(golf.BOX.y0)
    expect(g.moving).toBe(false)
  })
  it('moves on, and finishes after the last hole', () => {
    let g = golf.init('easy')
    for (let i = 0; i < 3; i++) g = golf.nextHole(g)
    expect(g.done).toBe(true)
    expect(golf.nextHole(golf.init('easy')).hole).toBe(1)
  })
  it('sand slows the ball more than grass', () => {
    const dist = (sandy: boolean) => {
      const base = golf.init('easy')
      const hole = golf.HOLES[0]
      const saved = hole.sand
      hole.sand = sandy ? [{ x: 0, y: 0, w: 480, h: 300 }] : []
      let g = golf.shoot(base, 0, 0.5)
      g = run(
        g,
        (x) => golf.step(x, 1 / 60),
        (x) => !x.moving,
      )
      hole.sand = saved
      return g.ball.x - base.ball.x
    }
    expect(dist(true)).toBeLessThan(dist(false))
  })
})

describe('sky hop', () => {
  it('bounces on a platform, climbs, and scores the height', () => {
    let s = hop.init('easy', mulberry32(1))
    const rand = mulberry32(2)
    for (let i = 0; i < 40; i++) s = hop.step(s, 0, 1 / 60, rand)
    expect(s.alive).toBe(true)
    expect(s.h).toBeGreaterThan(20)
    expect(hop.score(s)).toBeGreaterThanOrEqual(0)
  })
  it('falling off the bottom ends the run, and the camera never goes down', () => {
    let s = hop.init('hard', mulberry32(3))
    s = { ...s, platforms: [], vy: 0, h: 200, cam: 100, top: 9999 }
    const rand = mulberry32(1)
    s = run(
      s,
      (x) => hop.step(x, 0, 1 / 60, rand),
      (x) => !x.alive,
      600,
    )
    expect(s.alive).toBe(false)
    expect(s.cam).toBeGreaterThanOrEqual(100)
  })
  it('generates reachable gaps on every level, and harder levels add moving and breaking platforms', () => {
    for (const l of ['easy', 'medium', 'hard'] as const) {
      const s = hop.init(l, mulberry32(7))
      const reach = hop.CONFIG[l].jump ** 2 / (2 * hop.GRAVITY)
      expect(hop.CONFIG[l].gapMax).toBeLessThan(reach)
      const hs = s.platforms.map((p) => p.h).sort((a, b) => a - b)
      for (let i = 1; i < hs.length; i++) expect(hs[i] - hs[i - 1]).toBeLessThanOrEqual(hop.CONFIG[l].gapMax + 1e-6)
    }
    expect(hop.init('easy', mulberry32(1)).platforms.every((p) => p.kind === 'solid')).toBe(true)
    expect(hop.CONFIG.hard.moving + hop.CONFIG.hard.breaking).toBeGreaterThan(hop.CONFIG.medium.moving + hop.CONFIG.medium.breaking)
  })
  it('wraps sideways', () => {
    let s = hop.init('easy', mulberry32(1))
    s = { ...s, x: -hop.PLAYER_W - 1 }
    s = hop.step(s, -1, 1 / 60, mulberry32(1))
    expect(s.x).toBeGreaterThan(hop.W / 2)
  })
})

describe('road cross', () => {
  it('builds the same lanes for a seed, never two rivers in a row, and starts on grass', () => {
    for (let i = 0; i < 60; i++) {
      expect(cross.laneAt(5, i, 'medium')).toEqual(cross.laneAt(5, i, 'medium'))
      if (i < 3) expect(cross.laneAt(5, i, 'hard').kind).toBe('grass')
      if (i > 3 && cross.laneAt(5, i, 'hard').kind === 'river') expect(cross.laneAt(5, i - 1, 'hard').kind).not.toBe('river')
    }
    expect(cross.laneAt(1, 10, 'easy')).not.toEqual(cross.laneAt(2, 10, 'easy'))
  })
  it('hopping forward scores rows; you cannot go back past the chase line', () => {
    let s = cross.init(1, 'easy')
    s = cross.hop(s, 'up')
    expect(s.row).toBe(1)
    expect(s.best).toBe(1)
    s = { ...s, cool: 0 }
    expect(cross.hop(s, 'left').col).toBe(s.col - 1)
  })
  const findRow = (seed: number, kind: 'road' | 'river', level: 'easy' | 'medium' | 'hard' = 'medium') => {
    for (let i = 3; i < 200; i++) if (cross.laneAt(seed, i, level).kind === kind) return i
    throw new Error('none')
  }
  it('a car kills, and a ride on a log carries you but open water drowns', () => {
    const row = findRow(3, 'road')
    const lane = cross.laneAt(3, row, 'medium')
    const it = lane.items[0]
    let s = { ...cross.init(3, 'medium'), row, best: row }
    s = { ...s, col: cross.itemX(lane, it, 0) }
    expect(cross.step(s, 0.001).cause).toBe('car')

    const rr = findRow(4, 'river')
    const rl = cross.laneAt(4, rr, 'medium')
    const log = rl.items[0]
    const onLog = { ...cross.init(4, 'medium'), row: rr, best: rr, col: cross.itemX(rl, log, 0) }
    const moved = cross.step(onLog, 0.2)
    expect(moved.alive).toBe(true)
    expect(Math.sign(moved.col - onLog.col)).toBe(rl.dir)
    const gap = (() => {
      for (let x = 0; x < cross.COLS; x += 0.1) if (!cross.logUnder({ ...onLog, col: x })) return x
      return -1
    })()
    expect(cross.step({ ...onLog, col: gap }, 0.001).cause).toBe('water')
  })
  it('the chase line catches a player who stands still, and faster on harder levels', () => {
    let s = cross.init(9, 'easy')
    s = run(
      s,
      (x) => cross.step(x, 0.1),
      (x) => !x.alive,
      400,
    )
    expect(s.cause).toBe('chase')
    expect(cross.CONFIG.hard.chase).toBeGreaterThan(cross.CONFIG.easy.chase)
  })
  it('riding a log off the edge is fatal', () => {
    const row = findRow(4, 'river')
    const s = { ...cross.init(4, 'medium'), row, best: row, col: -0.7 }
    expect(cross.step(s, 0.001).alive).toBe(false)
  })
})
