/** Sliding tiles on an n×n board: tiles 1…n²-1 in order, the last cell empty (0). */
export const goal = (n: number): number[] => [...Array(n * n - 1).keys()].map((k) => k + 1).concat(0)

const neighbours = (n: number, i: number): number[] => {
  const x = i % n
  const y = Math.floor(i / n)
  return [x > 0 && i - 1, x < n - 1 && i + 1, y > 0 && i - n, y < n - 1 && i + n].filter((v): v is number => v !== false)
}

/** Slides the tile at `i` into the gap when it is next to it. */
export const slideTile = (b: number[], n: number, i: number): number[] | null => {
  const gap = b.indexOf(0)
  if (!neighbours(n, gap).includes(i)) return null
  const next = [...b]
  ;[next[gap], next[i]] = [next[i], next[gap]]
  return next
}

/** Shuffled by sliding at random from the finished board, so it can always be solved. */
export const shuffled = (n: number, rand: () => number, moves = 120): number[] => {
  let b = goal(n)
  let last = -1
  for (let k = 0; k < moves; k++) {
    const gap = b.indexOf(0)
    const opts = neighbours(n, gap).filter((v) => v !== last)
    const i = opts[Math.floor(rand() * opts.length)]
    last = gap
    b = slideTile(b, n, i) as number[]
  }
  return b.every((v, i) => v === goal(n)[i]) ? shuffled(n, rand, moves + 1) : b
}

export const isSolved = (b: number[], n: number): boolean => b.every((v, i) => v === goal(n)[i])
