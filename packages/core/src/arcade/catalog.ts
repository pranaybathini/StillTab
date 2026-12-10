import type { Difficulty } from './types'

export type Category = 'arcade' | 'classic' | 'logic' | 'casual'
/** points: higher is better. time and moves: lower is better. */
export type ScoreKind = 'points' | 'time' | 'moves'

export type GameMeta = {
  id: string
  name: string
  blurb: string
  category: Category
  kind: ScoreKind
  /** Easy, medium and hard change the game. False: it has one setting, filed under medium. */
  tiers: boolean
  /** Points games: the score that counts as a win at easy, medium and hard. */
  par?: readonly [number, number, number]
  /** Time games: a win this fast (seconds) on medium or hard counts as quick. */
  fast?: number
}

export const CATEGORIES: { id: Category; name: string }[] = [
  { id: 'arcade', name: 'Arcade' },
  { id: 'classic', name: 'Classics' },
  { id: 'logic', name: 'Brain & logic' },
  { id: 'casual', name: 'Casual' },
]

export const CATALOG: readonly GameMeta[] = [
  { id: 'sudoku', name: 'Sudoku', blurb: 'One answer, no guessing', category: 'logic', kind: 'time', tiers: true, fast: 240 },
  { id: 'word', name: 'Five letters', blurb: 'Find the word in six tries', category: 'logic', kind: 'moves', tiers: false },
  { id: '2048', name: '2048', blurb: 'Slide and merge to 2048', category: 'logic', kind: 'points', tiers: true, par: [1500, 5000, 12000] },
  { id: 'lights', name: 'Lights out', blurb: 'Switch every light off', category: 'logic', kind: 'moves', tiers: true },
  { id: 'c4', name: 'Four in a row', blurb: 'Out-think Stilltab', category: 'classic', kind: 'moves', tiers: true },
  { id: 'slide', name: 'Slide', blurb: 'Put the numbers in order', category: 'logic', kind: 'moves', tiers: true },
  { id: 'snake', name: 'Snake', blurb: 'Eat, grow, keep moving', category: 'arcade', kind: 'points', tiers: true, par: [8, 15, 25] },
  { id: 'mines', name: 'Minesweeper', blurb: 'Clear the field', category: 'classic', kind: 'time', tiers: true, fast: 90 },
  { id: 'memory', name: 'Memory', blurb: 'Find the pairs', category: 'logic', kind: 'moves', tiers: true },
  { id: 'ttt', name: 'Tic-tac-toe', blurb: 'Three in a row', category: 'classic', kind: 'moves', tiers: true },
  {
    id: 'dino',
    name: 'Dino run',
    blurb: 'Jump the cacti, duck the birds',
    category: 'arcade',
    kind: 'points',
    tiers: true,
    par: [300, 600, 1000],
  },
  { id: 'flap', name: 'Flap', blurb: 'Thread the gaps', category: 'arcade', kind: 'points', tiers: true, par: [8, 15, 25] },
  {
    id: 'bricks',
    name: 'Brick breaker',
    blurb: 'Bounce, aim, clear the wall',
    category: 'arcade',
    kind: 'points',
    tiers: true,
    par: [600, 1200, 2000],
  },
  { id: 'invaders', name: 'Invaders', blurb: 'Hold the line', category: 'arcade', kind: 'points', tiers: true, par: [800, 1600, 2600] },
  {
    id: 'asteroids',
    name: 'Asteroids',
    blurb: 'Rotate, thrust, shoot',
    category: 'arcade',
    kind: 'points',
    tiers: true,
    par: [600, 1500, 3000],
  },
  {
    id: 'blocks',
    name: 'Blocks',
    blurb: 'Stack and clear lines',
    category: 'classic',
    kind: 'points',
    tiers: true,
    par: [800, 2500, 6000],
  },
  { id: 'chess', name: 'Chess', blurb: 'The classic, against Stilltab', category: 'classic', kind: 'moves', tiers: true },
  { id: 'checkers', name: 'Checkers', blurb: 'Jump to win', category: 'classic', kind: 'moves', tiers: true },
  { id: 'solitaire', name: 'Solitaire', blurb: 'Build four foundations', category: 'classic', kind: 'time', tiers: true, fast: 300 },
  {
    id: 'maze',
    name: 'Maze chase',
    blurb: 'Eat the dots, dodge the ghosts',
    category: 'arcade',
    kind: 'points',
    tiers: true,
    par: [600, 1400, 2400],
  },
  { id: 'nonogram', name: 'Nonogram', blurb: 'Fill the picture from the clues', category: 'logic', kind: 'time', tiers: true, fast: 120 },
  { id: 'kakuro', name: 'Kakuro', blurb: 'Sums with no repeats', category: 'logic', kind: 'time', tiers: true, fast: 300 },
  { id: 'simon', name: 'Echo', blurb: 'Repeat the sequence', category: 'logic', kind: 'points', tiers: true, par: [6, 10, 14] },
  { id: 'reaction', name: 'Reaction', blurb: 'How fast are you', category: 'casual', kind: 'time', tiers: true },
  {
    id: 'pattern',
    name: 'Pattern memory',
    blurb: 'Remember the lit squares',
    category: 'logic',
    kind: 'points',
    tiers: true,
    par: [5, 8, 11],
  },
  { id: 'golf', name: 'Mini golf', blurb: 'Fewest strokes wins', category: 'casual', kind: 'moves', tiers: true },
  { id: 'pool', name: 'Pool', blurb: 'Pot the balls', category: 'casual', kind: 'moves', tiers: true },
  { id: 'bowling', name: 'Bowling', blurb: 'Ten frames', category: 'casual', kind: 'points', tiers: true, par: [90, 130, 170] },
  { id: 'hop', name: 'Sky hop', blurb: 'Bounce ever higher', category: 'casual', kind: 'points', tiers: true, par: [1500, 3500, 6000] },
  {
    id: 'cross',
    name: 'Road cross',
    blurb: 'Get across, one lane at a time',
    category: 'casual',
    kind: 'points',
    tiers: true,
    par: [12, 25, 40],
  },
]

const BY_ID = new Map(CATALOG.map((g) => [g.id, g]))
export const gameMeta = (id: string): GameMeta | undefined => BY_ID.get(id)

/** The difficulty a game is filed under: tiered games keep what was asked; others use medium. */
export const effectiveDifficulty = (id: string, asked: Difficulty): Difficulty => (gameMeta(id)?.tiers === false ? 'medium' : asked)

/** Whether `a` is a better score than `b` for this game. */
export const isBetter = (id: string, a: number, b: number): boolean => (gameMeta(id)?.kind === 'points' ? a > b : a < b)
