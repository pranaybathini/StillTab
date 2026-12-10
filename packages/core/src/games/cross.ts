/**
 * Road cross: hop forward across grass, roads and rivers. Lanes are generated from the seed, so a daily is the same for
 * everyone. Cars kill, rivers drown unless you stand on a log (which carries you), and a slow chase line behind you
 * keeps you moving. Score is the furthest row reached.
 */
import { mulberry32 } from './seed'

export type Level = 'easy' | 'medium' | 'hard'
export const COLS = 9
export const SPAN = COLS + 8
export const CONFIG = {
  easy: { road: 0.42, river: 0.14, speed: [1.2, 2.4], chase: 0.28 },
  medium: { road: 0.5, river: 0.22, speed: [1.6, 3.2], chase: 0.4 },
  hard: { road: 0.58, river: 0.28, speed: [2.2, 4.4], chase: 0.55 },
} as const

export type Kind = 'grass' | 'road' | 'river'
export type Item = { x0: number; w: number }
export type Lane = { kind: Kind; dir: 1 | -1; speed: number; items: Item[] }

const hash = (a: number, b: number) => (Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35)) >>> 0

/** The lane at row `i` for a given seed (row 0 is where you start). Deterministic. */
export const laneAt = (seed: number, i: number, level: Level): Lane => {
  const grass: Lane = { kind: 'grass', dir: 1, speed: 0, items: [] }
  if (i <= 2) return grass
  const rand = mulberry32(hash(seed, i))
  const c = CONFIG[level]
  // Never two rivers in a row, and always some grass after a run of hazards.
  const prev = i > 3 ? laneAt(seed, i - 1, level).kind : 'grass'
  const roll = rand()
  let kind: Kind = roll < c.road ? 'road' : roll < c.road + c.river ? 'river' : 'grass'
  if (kind === 'river' && prev === 'river') kind = 'road'
  const dir = rand() < 0.5 ? 1 : -1
  const speed = c.speed[0] + rand() * (c.speed[1] - c.speed[0])
  if (kind === 'grass') return { ...grass, dir }
  const items: Item[] = []
  const w = kind === 'road' ? 1.2 : 2.4
  const gap = kind === 'road' ? 3 + rand() * 3.4 : 1.5 + rand() * 1.4
  let x = rand() * 3
  while (x + w < SPAN) {
    const len = kind === 'road' && rand() < 0.25 ? w * 1.6 : kind === 'river' ? w + rand() * 1.2 : w
    items.push({ x0: x, w: len })
    x += len + gap
  }
  return { kind, dir: dir as 1 | -1, speed, items }
}

/** Centre of an item at time t (items wrap round a strip a little wider than the screen). */
export const itemX = (lane: Lane, it: Item, t: number): number => {
  const raw = it.x0 + it.w / 2 + lane.dir * lane.speed * t
  return (((raw % SPAN) + SPAN) % SPAN) - 4
}

export type Cross = {
  seed: number
  level: Level
  col: number
  row: number
  best: number
  t: number
  chase: number
  alive: boolean
  cause: '' | 'car' | 'water' | 'edge' | 'chase'
  cool: number
}

export const init = (seed: number, level: Level): Cross => ({
  seed,
  level,
  col: Math.floor(COLS / 2),
  row: 0,
  best: 0,
  t: 0,
  chase: -4,
  alive: true,
  cause: '',
  cool: 0,
})

export const hop = (s: Cross, dir: 'up' | 'down' | 'left' | 'right'): Cross => {
  if (!s.alive || s.cool > 0) return s
  let { col, row } = s
  if (dir === 'up') row += 1
  if (dir === 'down') row = Math.max(s.chase + 1, row - 1)
  if (dir === 'left') col = Math.max(0, Math.round(col) - 1)
  if (dir === 'right') col = Math.min(COLS - 1, Math.round(col) + 1)
  if (dir === 'up' || dir === 'down') col = Math.max(0, Math.min(COLS - 1, s.col))
  return { ...s, col, row, best: Math.max(s.best, row), cool: 0.09 }
}

export const logUnder = (s: Cross): Item | null => {
  const lane = laneAt(s.seed, s.row, s.level)
  if (lane.kind !== 'river') return null
  return lane.items.find((it) => Math.abs(itemX(lane, it, s.t) - s.col) < it.w / 2 + 0.1) ?? null
}

export const step = (s: Cross, dt: number): Cross => {
  if (!s.alive) return s
  const t = s.t + dt
  const lane = laneAt(s.seed, s.row, s.level)
  let col = s.col
  let cause: Cross['cause'] = ''
  const c = CONFIG[s.level]
  const chaseRow = Math.max(s.chase + c.chase * dt, s.best - 7)
  if (lane.kind === 'river') {
    const log = lane.items.find((it) => Math.abs(itemX(lane, it, t) - col) < it.w / 2 + 0.1)
    if (log) col += lane.dir * lane.speed * dt
    else cause = 'water'
  } else if (lane.kind === 'road') {
    if (lane.items.some((it) => Math.abs(itemX(lane, it, t) - col) < it.w / 2 + 0.4)) cause = 'car'
  }
  if (!cause && (col < -0.5 || col > COLS - 0.5)) cause = 'edge'
  if (!cause && s.row <= chaseRow) cause = 'chase'
  return { ...s, t, col, chase: chaseRow, cool: Math.max(0, s.cool - dt), alive: !cause, cause }
}
