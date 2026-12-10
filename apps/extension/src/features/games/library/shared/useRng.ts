import { useRef } from 'react'
import { games } from '@stilltab/core'

/** A random source that starts from the run's seed: the same seed gives the same game, which is what makes a daily challenge fair. */
export const useRng = (seed: number): (() => number) => {
  const ref = useRef<{ seed: number; fn: () => number } | null>(null)
  if (!ref.current || ref.current.seed !== seed) ref.current = { seed, fn: games.mulberry32(seed) }
  return ref.current.fn
}
