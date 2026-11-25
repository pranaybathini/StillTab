/** Lights out on an n×n board: pressing a cell flips it and its four neighbours; switch every light off. */
export const press = (b: boolean[], n: number, i: number): boolean[] => {
  const next = [...b]
  const x = i % n
  const y = Math.floor(i / n)
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const nx = x + dx
    const ny = y + dy
    if (nx >= 0 && ny >= 0 && nx < n && ny < n) next[ny * n + nx] = !next[ny * n + nx]
  }
  return next
}

/** A board made by pressing random cells from all-off, so it can always be solved. */
export const scramble = (n: number, rand: () => number, presses = n * 2): boolean[] => {
  let b: boolean[] = Array(n * n).fill(false)
  const cells = new Set<number>()
  while (cells.size < Math.min(presses, n * n)) cells.add(Math.floor(rand() * n * n))
  cells.forEach((i) => (b = press(b, n, i)))
  return b.some(Boolean) ? b : press(b, n, 0)
}

export const solved = (b: boolean[]): boolean => b.every((v) => !v)
