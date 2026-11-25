/** Minesweeper. Mines are laid after the first reveal, so the first click is always safe. Pure. */
export type Cell = { mine: boolean; open: boolean; flag: boolean; near: number }
export type Mines = { w: number; h: number; count: number; cells: Cell[]; laid: boolean; lost: boolean }

export const newMines = (w: number, h: number, count: number): Mines => ({
  w,
  h,
  count,
  cells: Array.from({ length: w * h }, () => ({ mine: false, open: false, flag: false, near: 0 })),
  laid: false,
  lost: false,
})

const around = (m: Mines, i: number): number[] => {
  const x = i % m.w
  const y = Math.floor(i / m.w)
  const out: number[] = []
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx
      const ny = y + dy
      if ((dx || dy) && nx >= 0 && ny >= 0 && nx < m.w && ny < m.h) out.push(ny * m.w + nx)
    }
  return out
}

const lay = (m: Mines, safe: number, rand: () => number): Mines => {
  const keepClear = new Set([safe, ...around(m, safe)])
  const spots = m.cells.map((_, i) => i).filter((i) => !keepClear.has(i))
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[spots[i], spots[j]] = [spots[j], spots[i]]
  }
  const mines = new Set(spots.slice(0, Math.min(m.count, spots.length)))
  const cells = m.cells.map((c, i) => ({ ...c, mine: mines.has(i) }))
  const withNear = cells.map((c, i) => ({ ...c, near: around(m, i).filter((k) => cells[k].mine).length }))
  return { ...m, cells: withNear, laid: true }
}

/** Opens a cell (and the empty area around it). Opening a mine loses. */
export const reveal = (m0: Mines, i: number, rand: () => number): Mines => {
  if (m0.lost || m0.cells[i].open || m0.cells[i].flag) return m0
  const m = m0.laid ? m0 : lay(m0, i, rand)
  const cells = m.cells.map((c) => ({ ...c }))
  if (cells[i].mine) {
    cells.forEach((c) => c.mine && (c.open = true))
    return { ...m, cells, lost: true }
  }
  const stack = [i]
  while (stack.length) {
    const k = stack.pop()!
    if (cells[k].open || cells[k].flag) continue
    cells[k].open = true
    if (cells[k].near === 0) stack.push(...around(m, k).filter((n) => !cells[n].open && !cells[n].mine))
  }
  return { ...m, cells }
}

export const toggleFlag = (m: Mines, i: number): Mines =>
  m.lost || m.cells[i].open ? m : { ...m, cells: m.cells.map((c, k) => (k === i ? { ...c, flag: !c.flag } : c)) }

export const minesWon = (m: Mines): boolean => m.laid && !m.lost && m.cells.every((c) => c.mine || c.open)
