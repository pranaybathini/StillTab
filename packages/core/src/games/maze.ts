/**
 * Maze chase: eat every dot in a maze, avoid the ghosts, eat a power pellet to turn the tables. The maze is generated from
 * the seed (so a daily is the same for everyone) and is left-right symmetrical with a tunnel across the middle.
 * Entities move tile to tile: (x, y) is the tile they are leaving, (dx, dy) the direction, `prog` how far along (0..1).
 */
export type Level = 'easy' | 'medium' | 'hard'
export const W = 19
export const H = 21
export type Ent = { x: number; y: number; dx: number; dy: number; prog: number }
export type Ghost = Ent & { kind: number; eaten: boolean; home: { x: number; y: number }; wait: number }
export type Maze = {
  grid: string[]
  player: Ent
  want: { dx: number; dy: number }
  ghosts: Ghost[]
  power: number
  combo: number
  score: number
  lives: number
  level: number
  dots: number
  clock: number
  hurt: number
  alive: boolean
}
export type MazeInput = { dx: number; dy: number } | null

export const CONFIG = {
  easy: { ghosts: 2, ghostSpeed: 4.4, playerSpeed: 6.2, fright: 9, lives: 4 },
  medium: { ghosts: 3, ghostSpeed: 5.2, playerSpeed: 6.2, fright: 7, lives: 3 },
  hard: { ghosts: 4, ghostSpeed: 5.9, playerSpeed: 6.2, fright: 5, lives: 3 },
} as const

const DIRS = [
  { dx: 0, dy: -1 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 1, dy: 0 },
]
const wrapX = (x: number) => (x + W) % W

/** Builds the maze: a random spanning maze, loops knocked through dead ends, mirrored left to right, tunnel in the middle. */
export const makeGrid = (rand: () => number): string[] => {
  const g: string[][] = Array.from({ length: H }, () => Array<string>(W).fill('#'))
  const halfCells = [1, 3, 5, 7, 9] // columns 1..9 are generated, then mirrored
  const seen = new Set<string>()
  const stack: [number, number][] = [[1, 1]]
  seen.add('1,1')
  g[1][1] = ' '
  while (stack.length) {
    const [r, c] = stack[stack.length - 1]
    const opts = [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2],
    ]
      .map(([dr, dc]) => [r + dr, c + dc])
      .filter(([nr, nc]) => nr >= 1 && nr <= H - 2 && halfCells.includes(nc) && !seen.has(`${nr},${nc}`))
    if (!opts.length) {
      stack.pop()
      continue
    }
    const [nr, nc] = opts[Math.floor(rand() * opts.length)]
    g[(r + nr) / 2][(c + nc) / 2] = ' '
    g[nr][nc] = ' '
    seen.add(`${nr},${nc}`)
    stack.push([nr, nc])
  }
  // Open loops: knock out some walls between cells, and always the cells' centre column joint, so the halves meet.
  for (let r = 1; r <= H - 2; r += 2) for (const c of [2, 4, 6, 8]) if (g[r][c] === '#' && rand() < 0.35) g[r][c] = ' '
  for (let r = 2; r <= H - 3; r += 2) for (const c of halfCells) if (g[r][c] === '#' && rand() < 0.3) g[r][c] = ' '
  for (let r = 1; r <= H - 2; r += 2) g[r][10] = ' ' // the centre column is open on every cell row: one joint per mirrored row
  for (let r = 1; r <= H - 2; r += 4) if (g[r][9] === '#') g[r][9] = ' '
  // Remove dead ends, which feel unfair.
  const open = (r: number, c: number) => r >= 0 && r < H && c >= 0 && c < W && g[r][c] !== '#'
  for (let r = 1; r <= H - 2; r++)
    for (let c = 1; c <= 9; c++) {
      if (g[r][c] === '#') continue
      const n = DIRS.filter((d) => open(r + d.dy, c + d.dx)).length
      if (n <= 1) {
        const walls = DIRS.filter((d) => !open(r + d.dy, c + d.dx) && r + d.dy > 0 && r + d.dy < H - 1 && c + d.dx > 0 && c + d.dx < 10)
        if (walls.length) {
          const d = walls[Math.floor(rand() * walls.length)]
          g[r + d.dy][c + d.dx] = ' '
        }
      }
    }
  // Mirror the left half onto the right.
  for (let r = 0; r < H; r++) for (let c = 0; c < 9; c++) g[r][W - 1 - c] = g[r][c]
  // The tunnel through the middle row, joined to the maze at the nearest open cells.
  const mid = (H - 1) / 2
  for (const c of [0, 1, W - 2, W - 1]) g[mid][c] = ' '
  if (g[mid - 1][1] === '#' && g[mid + 1][1] === '#') g[mid + 1][1] = ' '
  if (g[mid - 1][W - 2] === '#' && g[mid + 1][W - 2] === '#') g[mid + 1][W - 2] = ' '
  return g.map((row) => row.join(''))
}

const reachable = (g: string[], from: { x: number; y: number }): Set<string> => {
  const seen = new Set<string>([`${from.x},${from.y}`])
  const q = [from]
  while (q.length) {
    const p = q.pop()!
    for (const d of DIRS) {
      const x = wrapX(p.x + d.dx)
      const y = p.y + d.dy
      if (y < 0 || y >= H || g[y][x] === '#' || seen.has(`${x},${y}`)) continue
      seen.add(`${x},${y}`)
      q.push({ x, y })
    }
  }
  return seen
}

const PLAYER_START = { x: 9, y: 19 }
const GHOST_HOMES = [
  { x: 9, y: 9 },
  { x: 7, y: 11 },
  { x: 11, y: 11 },
  { x: 9, y: 13 },
]

/** Lays dots on every reachable floor tile, power pellets in the four far corners. */
export const populate = (grid: string[]): { grid: string[]; dots: number } => {
  const reach = reachable(grid, PLAYER_START)
  const g = grid.map((row) => [...row])
  let dots = 0
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (grid[y][x] === '#' || !reach.has(`${x},${y}`)) {
        if (grid[y][x] !== '#') g[y][x] = '#' // unreachable pockets become wall, so every dot can be eaten
        continue
      }
      g[y][x] = '.'
      dots++
    }
  const corners = [
    [1, 1],
    [W - 2, 1],
    [1, H - 2],
    [W - 2, H - 2],
  ]
  for (const [cx, cy] of corners) {
    let best: [number, number] | null = null
    let bestD = Infinity
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (g[y][x] === '.') {
          const d = Math.abs(x - cx) + Math.abs(y - cy)
          if (d < bestD) {
            bestD = d
            best = [x, y]
          }
        }
    if (best) g[best[1]][best[0]] = 'o'
  }
  for (const p of [PLAYER_START, ...GHOST_HOMES])
    if (g[p.y][p.x] === '.') {
      g[p.y][p.x] = ' '
      dots--
    }
  return { grid: g.map((r) => r.join('')), dots }
}

const ent = (x: number, y: number): Ent => ({ x, y, dx: 0, dy: 0, prog: 0 })

export const init = (level: Level, rand: () => number, depth = 1): Maze => {
  let grid = makeGrid(rand)
  // Make sure the start and the ghost homes are open and joined to the maze.
  for (const p of [PLAYER_START, ...GHOST_HOMES]) grid[p.y] = grid[p.y].slice(0, p.x) + ' ' + grid[p.y].slice(p.x + 1)
  const pop = populate(grid)
  grid = pop.grid
  const cfg = CONFIG[level]
  const homes = GHOST_HOMES.slice(0, cfg.ghosts)
  return {
    grid,
    player: ent(PLAYER_START.x, PLAYER_START.y),
    want: { dx: 0, dy: 0 },
    ghosts: homes.map((h, i) => ({ ...ent(h.x, h.y), kind: i, eaten: false, home: h, wait: 1 + i * 1.5 })),
    power: 0,
    combo: 0,
    score: 0,
    lives: cfg.lives,
    level: depth,
    dots: pop.dots,
    clock: 0,
    hurt: 0,
    alive: true,
  }
}

export const walkable = (grid: string[], x: number, y: number) => y >= 0 && y < H && grid[y][wrapX(x)] !== '#'

/** Where an entity is, in tile units (so the screen can draw it between tiles). */
export const pos = (e: Ent) => ({ x: e.x + e.dx * e.prog, y: e.y + e.dy * e.prog })

const advance = (e: Ent, speed: number, dt: number, choose: (e: Ent) => { dx: number; dy: number }, grid: string[]): Ent => {
  let { x, y, dx, dy, prog } = e
  let left = speed * dt
  for (let guard = 0; guard < 4 && left > 0; guard++) {
    if (dx === 0 && dy === 0) {
      const d = choose({ x, y, dx, dy, prog })
      if (!d.dx && !d.dy) return { x, y, dx: 0, dy: 0, prog: 0 }
      dx = d.dx
      dy = d.dy
    }
    const room = 1 - prog
    if (left < room) {
      prog += left
      left = 0
    } else {
      left -= room
      x = wrapX(x + dx)
      y += dy
      prog = 0
      const d = choose({ x, y, dx, dy, prog })
      dx = d.dx
      dy = d.dy
      if (!walkable(grid, x + dx, y + dy)) {
        dx = 0
        dy = 0
      }
    }
  }
  return { x, y, dx, dy, prog }
}

const ghostChoice =
  (s: Maze, g: Ghost, rand: () => number) =>
  (e: Ent): { dx: number; dy: number } => {
    const options = DIRS.filter((d) => walkable(s.grid, e.x + d.dx, e.y + d.dy) && !(d.dx === -e.dx && d.dy === -e.dy && (e.dx || e.dy)))
    const any = options.length ? options : DIRS.filter((d) => walkable(s.grid, e.x + d.dx, e.y + d.dy))
    if (!any.length) return { dx: 0, dy: 0 }
    const frightened = s.power > 0 && !g.eaten
    if (frightened || (g.kind >= 2 && rand() < 0.35)) return any[Math.floor(rand() * any.length)]
    const p = pos(s.player)
    const scatter = Math.floor(s.clock / 6) % 4 === 0
    const corner = [
      { x: 1, y: 1 },
      { x: W - 2, y: 1 },
      { x: 1, y: H - 2 },
      { x: W - 2, y: H - 2 },
    ][g.kind % 4]
    let target = g.eaten ? g.home : scatter && g.kind % 2 ? corner : { x: p.x, y: p.y }
    if (!g.eaten && !(scatter && g.kind % 2) && g.kind === 1) target = { x: p.x + s.player.dx * 4, y: p.y + s.player.dy * 4 }
    let best = any[0]
    let bestD = Infinity
    for (const d of any) {
      const dist = (e.x + d.dx - target.x) ** 2 + (e.y + d.dy - target.y) ** 2
      if (dist < bestD) {
        bestD = dist
        best = d
      }
    }
    return best
  }

export const step = (s: Maze, input: MazeInput, dt: number, level: Level, rand: () => number): Maze => {
  if (!s.alive) return s
  const cfg = CONFIG[level]
  const clock = s.clock + dt
  const want = input ?? s.want
  const speedUp = 1 + (s.level - 1) * 0.06
  let grid = s.grid
  let { score, dots, power, combo } = s
  power = Math.max(0, power - dt)
  if (power === 0) combo = 0

  const choosePlayer = (e: Ent) => {
    if ((want.dx || want.dy) && walkable(grid, e.x + want.dx, e.y + want.dy)) return want
    if ((e.dx || e.dy) && walkable(grid, e.x + e.dx, e.y + e.dy)) return { dx: e.dx, dy: e.dy }
    return { dx: 0, dy: 0 }
  }
  let player = s.player
  // A reversal is allowed at any moment: it simply swaps ends of the segment.
  if ((want.dx || want.dy) && (player.dx || player.dy) && want.dx === -player.dx && want.dy === -player.dy) {
    player = { x: wrapX(player.x + player.dx), y: player.y + player.dy, dx: want.dx, dy: want.dy, prog: 1 - player.prog }
  }
  player = advance(player, cfg.playerSpeed * speedUp, dt, choosePlayer, grid)
  const tile = { x: Math.round(pos(player).x) % W, y: Math.round(pos(player).y) }
  const cell = grid[tile.y]?.[wrapX(tile.x)]
  if (cell === '.' || cell === 'o') {
    grid = grid.map((row, y) => (y === tile.y ? row.slice(0, wrapX(tile.x)) + ' ' + row.slice(wrapX(tile.x) + 1) : row))
    dots -= 1
    score += cell === 'o' ? 50 : 10
    if (cell === 'o') {
      power = cfg.fright
      combo = 0
    }
  }

  let ghosts = s.ghosts.map((g) => {
    if (g.wait > 0) return { ...g, wait: g.wait - dt }
    const frightened = power > 0 && !g.eaten
    const speed = (frightened ? cfg.ghostSpeed * 0.6 : g.eaten ? cfg.ghostSpeed * 1.8 : cfg.ghostSpeed) * speedUp
    const moved = advance(g, speed, dt, ghostChoice({ ...s, grid, power, clock, player }, g, rand), grid)
    const home = g.eaten && moved.x === g.home.x && moved.y === g.home.y && moved.prog === 0
    return { ...g, ...moved, eaten: home ? false : g.eaten, wait: home ? 1.5 : 0 }
  })

  let { lives, hurt } = s
  hurt = Math.max(0, hurt - dt)
  const pp = pos(player)
  const touching = ghosts.filter((g) => {
    const gp = pos(g)
    return !g.eaten && g.wait <= 0 && Math.hypot(gp.x - pp.x, gp.y - pp.y) < 0.65
  })
  let respawn = false
  for (const g of touching) {
    if (power > 0) {
      combo += 1
      score += 100 * 2 ** combo
      ghosts = ghosts.map((o) => (o === g ? { ...o, eaten: true } : o))
    } else if (hurt === 0) {
      lives -= 1
      hurt = 2
      respawn = true
    }
  }
  if (respawn) {
    player = ent(PLAYER_START.x, PLAYER_START.y)
    ghosts = ghosts.map((g, i) => ({ ...g, ...ent(g.home.x, g.home.y), eaten: false, wait: 1.5 + i * 0.8 }))
    power = 0
  }

  if (dots <= 0 && lives > 0) {
    // A cleared maze: a fresh one, a little faster, lives kept.
    const next = init(level, rand, s.level + 1)
    return { ...next, score: score + 200, lives, want: { dx: 0, dy: 0 } }
  }
  return { ...s, grid, player, want, ghosts, power, combo, score, lives: Math.max(0, lives), dots, clock, hurt, alive: lives > 0 }
}
