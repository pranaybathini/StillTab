import { describe, expect, it } from 'vitest'
import { maze } from './index'
import { mulberry32 } from './seed'

const countCells = (g: string[], ch: string) => g.join('').split(ch).length - 1

describe('maze chase', () => {
  it('builds the same maze for the same seed and different ones otherwise', () => {
    expect(maze.makeGrid(mulberry32(7))).toEqual(maze.makeGrid(mulberry32(7)))
    expect(maze.makeGrid(mulberry32(7))).not.toEqual(maze.makeGrid(mulberry32(8)))
  })
  it('is the right size, walled round, and symmetrical', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const g = maze.makeGrid(mulberry32(seed))
      expect(g).toHaveLength(maze.H)
      for (const row of g) expect(row).toHaveLength(maze.W)
      for (const row of g) expect(row).toBe([...row].reverse().join(''))
      expect(g[0]).toBe('#'.repeat(maze.W))
      expect(g[maze.H - 1]).toBe('#'.repeat(maze.W))
    }
  })
  it('lets the player reach every dot (many seeds), with four power pellets', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = maze.init('medium', mulberry32(seed))
      expect(countCells(s.grid, 'o')).toBe(4)
      expect(s.dots).toBe(countCells(s.grid, '.') + countCells(s.grid, 'o'))
      // Walk every tile from the start: every dot must be on the visited set.
      const seen = new Set<string>(['9,19'])
      const q: [number, number][] = [[9, 19]]
      while (q.length) {
        const [x, y] = q.pop()!
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = (x + dx + maze.W) % maze.W
          const ny = y + dy
          if (ny < 0 || ny >= maze.H || s.grid[ny][nx] === '#' || seen.has(`${nx},${ny}`)) continue
          seen.add(`${nx},${ny}`)
          q.push([nx, ny])
        }
      }
      for (let y = 0; y < maze.H; y++)
        for (let x = 0; x < maze.W; x++) if ('.o'.includes(s.grid[y][x])) expect(seen.has(`${x},${y}`)).toBe(true)
    }
  })
  it('has more ghosts on harder levels', () => {
    expect(maze.init('easy', mulberry32(1)).ghosts).toHaveLength(2)
    expect(maze.init('hard', mulberry32(1)).ghosts).toHaveLength(4)
    expect(maze.CONFIG.hard.fright).toBeLessThan(maze.CONFIG.easy.fright)
  })
  it('moves along open corridors, stops at walls, and eats dots for points', () => {
    let s = maze.init('easy', mulberry32(3))
    const open = [
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: -1 },
    ].find((d) => maze.walkable(s.grid, 9 + d.dx, 19 + d.dy))!
    s = { ...s, ghosts: [] }
    let ate = false
    for (let i = 0; i < 120; i++) {
      const before = s.score
      s = maze.step(s, i === 0 ? open : null, 1 / 60, 'easy', mulberry32(i))
      if (s.score > before) ate = true
    }
    expect(ate).toBe(true)
    const p = maze.pos(s.player)
    expect(maze.walkable(s.grid, Math.round(p.x), Math.round(p.y))).toBe(true)
  })
  it('costs a life when a ghost catches you, and gives them a moment to scatter', () => {
    const s0 = maze.init('medium', mulberry32(2))
    const g = { ...s0.ghosts[0], x: s0.player.x, y: s0.player.y, wait: 0 }
    const s = maze.step({ ...s0, ghosts: [g, ...s0.ghosts.slice(1)] }, null, 1 / 60, 'medium', mulberry32(1))
    expect(s.lives).toBe(s0.lives - 1)
    expect(s.hurt).toBeGreaterThan(0)
    expect(s.ghosts.every((x) => x.wait > 0)).toBe(true)
  })
  it('lets you eat ghosts under a power pellet, for growing points', () => {
    const s0 = maze.init('medium', mulberry32(2))
    const g = { ...s0.ghosts[0], x: s0.player.x, y: s0.player.y, wait: 0 }
    const s = maze.step({ ...s0, power: 5, ghosts: [g, ...s0.ghosts.slice(1)] }, null, 1 / 60, 'medium', mulberry32(1))
    expect(s.lives).toBe(s0.lives)
    expect(s.score).toBe(200)
    expect(s.ghosts[0].eaten).toBe(true)
  })
  it('ends with no lives, and builds a faster maze when cleared', () => {
    const s0 = maze.init('easy', mulberry32(4))
    const g = { ...s0.ghosts[0], x: s0.player.x, y: s0.player.y, wait: 0 }
    expect(maze.step({ ...s0, lives: 1, ghosts: [g] }, null, 1 / 60, 'easy', mulberry32(1)).alive).toBe(false)
    // Only one dot left, and the player is standing on it: eating it clears the maze.
    const bare = s0.grid.map((r) => r.replace(/[.o]/g, ' '))
    bare[s0.player.y] = bare[s0.player.y].slice(0, s0.player.x) + '.' + bare[s0.player.y].slice(s0.player.x + 1)
    const next = maze.step({ ...s0, dots: 1, grid: bare, ghosts: [] }, null, 1 / 60, 'easy', mulberry32(1))
    expect(next.level).toBe(2)
    expect(next.score).toBeGreaterThanOrEqual(200)
  })
})
