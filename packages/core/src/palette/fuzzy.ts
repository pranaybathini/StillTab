/**
 * Ranking for the command palette. Pure: no clock (callers pass `now`), no DOM.
 *
 * Tiers, highest first: exact > prefix > word-boundary > substring > subsequence > one typo.
 * Tier gaps (>= 100) are wider than the frecency boost cap (`BOOST_CAP`), so history only reorders
 * results inside a tier and never lifts a weaker kind of match over a stronger one.
 */

export const SCORE = { exact: 1000, prefix: 800, word: 600, substring: 400, subsequence: 200, typo: 100 } as const
export const BOOST_CAP = 60

const WORD_SPLIT = /[\s\-_./:,]+/

const norm = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')

const words = (s: string): string[] => s.split(WORD_SPLIT).filter(Boolean)

/** Edit distance with adjacent swaps counted as one edit, capped: returns cap+1 when over. */
const editDistance = (a: string, b: string, cap: number): number => {
  if (Math.abs(a.length - b.length) > cap) return cap + 1
  const rows: number[][] = []
  for (let i = 0; i <= a.length; i++) {
    rows.push(new Array<number>(b.length + 1).fill(0))
    rows[i][0] = i
  }
  for (let j = 0; j <= b.length; j++) rows[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let d = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, rows[i - 2][j - 2] + 1)
      rows[i][j] = d
    }
  }
  return rows[a.length][b.length]
}

/** Score of one query token (already normalised) against normalised text; 0 = no match. */
const scoreToken = (token: string, text: string, textWords: string[]): number => {
  if (text === token) return SCORE.exact
  if (text.startsWith(token)) return SCORE.prefix - Math.min(text.length - token.length, 99)
  if (textWords.some((w) => w.startsWith(token))) return SCORE.word - Math.min(text.length, 99)
  const at = text.indexOf(token)
  if (at >= 0) return SCORE.substring - Math.min(at, 99)
  if (token.length >= 2) {
    // Subsequence: every letter in order. Fewer gaps score higher.
    let from = 0
    let gaps = 0
    let last = -1
    for (const ch of token) {
      const i = text.indexOf(ch, from)
      if (i < 0) {
        gaps = -1
        break
      }
      if (last >= 0 && i !== last + 1) gaps++
      last = i
      from = i + 1
    }
    if (gaps >= 0 && token.length >= 3) return SCORE.subsequence - Math.min(gaps * 8, 90)
    if (gaps >= 0 && gaps === 0) return SCORE.subsequence
  }
  // Modest typo tolerance: one edit, only for tokens of 4+ letters, against a word or a word's same-length prefix.
  if (token.length >= 4) {
    for (const w of textWords) {
      if (editDistance(token, w, 1) <= 1 || editDistance(token, w.slice(0, token.length), 1) <= 1) return SCORE.typo
    }
  }
  return 0
}

/** Score of `query` against `text`. Every space-separated token must match; the weakest token decides. 0 = no match. */
export const fuzzyScore = (query: string, text: string): number => {
  const q = norm(query).trim()
  if (!q) return 0
  const t = norm(text)
  const tw = words(t)
  const tokens = q.split(/\s+/)
  let worst = Infinity
  for (const token of tokens) {
    const s = scoreToken(token, t, tw)
    if (s === 0) return 0
    worst = Math.min(worst, s)
  }
  return worst
}

/** What the palette remembers about a result id. */
export type Recent = { id: string; count: number; last: number }

export const HALF_LIFE_DAYS = 14
const DAY = 86_400_000

/** Use count, decayed by age (half-life two weeks). */
export const frecency = (r: Recent | undefined, now: number): number =>
  r ? r.count * Math.pow(0.5, Math.max(0, now - r.last) / (HALF_LIFE_DAYS * DAY)) : 0

const boost = (f: number): number => Math.min(BOOST_CAP, 20 * Math.log2(1 + f))

export const MAX_RECENTS = 40

/** Records one use. Keeps the list short: the least valuable entries are dropped first. */
export const recordUse = (list: readonly Recent[], id: string, now: number): Recent[] => {
  const hit = list.find((r) => r.id === id)
  const next = hit ? list.map((r) => (r.id === id ? { id, count: r.count + 1, last: now } : r)) : [...list, { id, count: 1, last: now }]
  if (next.length <= MAX_RECENTS) return next
  return [...next].sort((a, b) => frecency(b, now) - frecency(a, now)).slice(0, MAX_RECENTS)
}

export type Searchable = { id: string; title: string; keywords?: string }
export type Ranked<T> = { item: T; score: number }

/**
 * Matches `items` against `query`, best first, at most `limit`. The title counts fully, keywords at 70%.
 * Ties keep the input order (the sort is stable and the index is the final key). With an empty query,
 * the items you use most come first, then the rest in input order.
 */
export const rank = <T extends Searchable>(
  items: readonly T[],
  query: string,
  recents: readonly Recent[],
  now: number,
  limit = 50,
): Ranked<T>[] => {
  const byId = new Map(recents.map((r) => [r.id, r]))
  const q = query.trim()
  const scored: { item: T; score: number; index: number }[] = []
  items.forEach((item, index) => {
    const f = frecency(byId.get(item.id), now)
    if (!q) {
      scored.push({ item, score: boost(f), index })
      return
    }
    const base = Math.max(fuzzyScore(q, item.title), item.keywords ? Math.floor(fuzzyScore(q, item.keywords) * 0.7) : 0)
    if (base > 0) scored.push({ item, score: base + boost(f), index })
  })
  scored.sort((a, b) => b.score - a.score || a.index - b.index)
  return scored.slice(0, limit).map(({ item, score }) => ({ item, score }))
}
