/** Memory (pairs): a shuffled deck of `pairs` symbol pairs. Pure; `rand` shuffles. */
export const deck = <T>(symbols: readonly T[], pairs: number, rand: () => number): T[] => {
  const cards = symbols.slice(0, pairs).flatMap((s) => [s, s])
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  return cards
}
