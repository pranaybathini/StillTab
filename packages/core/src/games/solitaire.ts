/** Klondike. Cards are 0..51: suit = floor(c / 13) (spades, hearts, diamonds, clubs), rank = c % 13 (0 is the ace). */
export type Level = 'easy' | 'medium' | 'hard'
export type Column = { down: number[]; up: number[] }
export type Solitaire = {
  stock: number[]
  waste: number[]
  found: number[][]
  tab: Column[]
  draw: 1 | 3
  passes: number
  maxPasses: number
  moves: number
}

export const suitOf = (c: number) => Math.floor(c / 13)
export const rankOf = (c: number) => c % 13
export const isRed = (c: number) => suitOf(c) === 1 || suitOf(c) === 2
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
export const SUITS = ['♠', '♥', '♦', '♣']

/** Easy draws one card at a time without limit; medium draws three; hard draws three and allows only three trips through the stock. */
export const CONFIG = { easy: { draw: 1, passes: Infinity }, medium: { draw: 3, passes: Infinity }, hard: { draw: 3, passes: 3 } } as const

export const deal = (level: Level, rand: () => number): Solitaire => {
  const deck = Array.from({ length: 52 }, (_, i) => i)
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const tab: Column[] = []
  let k = 0
  for (let c = 0; c < 7; c++) {
    const cards = deck.slice(k, k + c + 1)
    k += c + 1
    tab.push({ down: cards.slice(0, -1), up: cards.slice(-1) })
  }
  return {
    stock: deck.slice(k),
    waste: [],
    found: [[], [], [], []],
    tab,
    draw: CONFIG[level].draw,
    passes: 0,
    maxPasses: CONFIG[level].passes,
    moves: 0,
  }
}

const flip = (t: Column[]): Column[] =>
  t.map((c) => (c.up.length || !c.down.length ? c : { down: c.down.slice(0, -1), up: [c.down[c.down.length - 1]] }))

export const canDraw = (s: Solitaire) => s.stock.length > 0 || (s.waste.length > 0 && s.passes < s.maxPasses)

export const drawCards = (s: Solitaire): Solitaire => {
  if (s.stock.length) {
    const n = Math.min(s.draw, s.stock.length)
    return { ...s, stock: s.stock.slice(0, -n), waste: [...s.waste, ...s.stock.slice(-n).reverse()], moves: s.moves + 1 }
  }
  if (!canDraw(s)) return s
  return { ...s, stock: [...s.waste].reverse(), waste: [], passes: s.passes + 1, moves: s.moves + 1 }
}

export const fitsFoundation = (s: Solitaire, c: number) => s.found[suitOf(c)].length === rankOf(c)
export const fitsColumn = (col: Column, c: number) => {
  const top = col.up[col.up.length - 1]
  if (top === undefined) return rankOf(c) === 12 && col.down.length === 0
  return isRed(top) !== isRed(c) && rankOf(top) === rankOf(c) + 1
}

export type From = { kind: 'waste' } | { kind: 'tab'; col: number; index: number } | { kind: 'found'; suit: number }
export type To = { kind: 'tab'; col: number } | { kind: 'found' }

/** The cards a source would lift (the whole face-up run from `index` for a column). */
export const lifted = (s: Solitaire, f: From): number[] =>
  f.kind === 'waste' ? s.waste.slice(-1) : f.kind === 'found' ? s.found[f.suit].slice(-1) : s.tab[f.col].up.slice(f.index)

export const canMove = (s: Solitaire, f: From, t: To): boolean => {
  const cards = lifted(s, f)
  if (!cards.length) return false
  if (t.kind === 'found') return cards.length === 1 && fitsFoundation(s, cards[0]) && !(f.kind === 'found')
  if (f.kind === 'tab' && f.col === t.col) return false
  return fitsColumn(s.tab[t.col], cards[0])
}

export const move = (s: Solitaire, f: From, t: To): Solitaire => {
  if (!canMove(s, f, t)) return s
  const cards = lifted(s, f)
  let { waste, found, tab } = s
  if (f.kind === 'waste') waste = waste.slice(0, -1)
  else if (f.kind === 'found') found = found.map((p, i) => (i === f.suit ? p.slice(0, -1) : p))
  else tab = tab.map((c, i) => (i === f.col ? { ...c, up: c.up.slice(0, f.index) } : c))
  if (t.kind === 'found') found = found.map((p, i) => (i === suitOf(cards[0]) ? [...p, cards[0]] : p))
  else tab = tab.map((c, i) => (i === t.col ? { ...c, up: [...c.up, ...cards] } : c))
  return { ...s, waste, found, tab: flip(tab), moves: s.moves + 1 }
}

/** The first foundation a card can go to, for a double-click. */
export const autoTarget = (s: Solitaire, f: From): To | null => {
  const t: To = { kind: 'found' }
  return canMove(s, f, t) ? t : null
}

export const won = (s: Solitaire) => s.found.every((p) => p.length === 13)

/** Is there any move left? Used to say "no moves" instead of leaving the player guessing. */
export const hasMoves = (s: Solitaire): boolean => {
  if (canDraw(s)) return true
  const froms: From[] = [{ kind: 'waste' }, ...s.tab.flatMap((c, col) => c.up.map((_, index) => ({ kind: 'tab', col, index }) as From))]
  return froms.some((f) =>
    (['found', ...s.tab.map((_, col) => col)] as const).some((t) =>
      canMove(s, f, t === 'found' ? { kind: 'found' } : { kind: 'tab', col: t }),
    ),
  )
}
