/** The Bookmarks widget's pure parts: one pass over the browser's tree, local fuzzy search and the choice of layout. */

export type BookmarkNode = {
  id?: string
  parentId?: string
  title: string
  url?: string
  dateAdded?: number
  syncing?: boolean
  children?: BookmarkNode[]
}

export type BookmarkItem = {
  id: string
  parentId?: string
  title: string
  url?: string // folders have none
  added: number
  childIds: string[]
  /** Bookmarks anywhere underneath a folder. */
  count: number
}

export type BookmarkIndex = {
  byId: ReadonlyMap<string, BookmarkItem>
  /** Chrome's top folders ("Bookmarks bar", "Other bookmarks"). They cannot be renamed, moved or deleted. */
  rootIds: string[]
  links: BookmarkItem[]
  folders: BookmarkItem[]
}

/** Only web addresses are listed: `javascript:` and browser pages cannot be opened from here. */
export const indexBookmarks = (tree: readonly BookmarkNode[]): BookmarkIndex => {
  const byId = new Map<string, BookmarkItem>()
  const links: BookmarkItem[] = []
  const folders: BookmarkItem[] = []
  const add = (n: BookmarkNode, parentId?: string): BookmarkItem | undefined => {
    if (!n.id || (n.url !== undefined && !/^https?:\/\//i.test(n.url))) return
    const item: BookmarkItem = {
      id: n.id,
      parentId,
      title: n.title || n.url || 'Untitled folder',
      url: n.url,
      added: n.dateAdded ?? 0,
      childIds: [],
      count: 0,
    }
    byId.set(item.id, item)
    if (item.url) links.push(item)
    else {
      folders.push(item)
      for (const c of n.children ?? []) {
        const child = add(c, item.id)
        if (!child) continue
        item.childIds.push(child.id)
        item.count += child.url ? 1 : child.count
      }
    }
    return item
  }
  // The single untitled root is a wrapper, not a folder anyone sees.
  const rootIds: string[] = []
  for (const top of tree[0]?.children ?? []) {
    const item = add(top)
    if (!item) continue
    rootIds.push(item.id)
    // Signed in to Chrome there can be two of a top folder, one in the account and one on this device, under one name.
    // Say which is which, or a folder deleted from one looks as if it never went.
    const twin = (tree[0]?.children ?? []).some((o) => o !== top && o.title === top.title && o.syncing !== top.syncing)
    if (twin) item.title += top.syncing ? ' (account)' : ' (this device)'
  }
  return { byId, rootIds, links, folders }
}

/** The folders leading to `id`, outermost first, ending with `id` itself. */
export const pathTo = (index: BookmarkIndex, id: string | undefined): BookmarkItem[] => {
  const path: BookmarkItem[] = []
  for (let at = id ? index.byId.get(id) : undefined; at; at = at.parentId ? index.byId.get(at.parentId) : undefined) path.unshift(at)
  return path
}

export const hostName = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** `[start, end)` character ranges of a match, for highlighting. */
export type Ranges = [number, number][]

/** One word against one text: a plain substring scores highest; otherwise letters in order, close together. */
export const fuzzyMatch = (word: string, text: string): { score: number; ranges: Ranges } | null => {
  const hay = text.toLowerCase()
  const at = hay.indexOf(word)
  if (at >= 0) {
    const startsWord = at === 0 || /[\s/._-]/.test(hay[at - 1])
    return { score: 100 + (startsWord ? 40 : 0) - Math.min(at, 30), ranges: [[at, at + word.length]] }
  }
  if (word.length < 3) return null
  const ranges: Ranges = []
  let from = 0
  for (const ch of word) {
    const i = hay.indexOf(ch, from)
    if (i < 0) return null
    const last = ranges[ranges.length - 1]
    if (last && last[1] === i) last[1] = i + 1
    else ranges.push([i, i + 1])
    from = i + 1
  }
  const spread = ranges[ranges.length - 1][1] - ranges[0][0]
  // Letters scattered over a long text are not a match anyone meant.
  return spread > word.length * 3 ? null : { score: 50 - spread, ranges }
}

export type BookmarkHit = { item: BookmarkItem; titleRanges: Ranges; hostRanges: Ranges; path: string }

/** Every word must be found in the title, address or folder path. Folders match by name. Best first. */
export const searchBookmarks = (index: BookmarkIndex, query: string, limit = 100): BookmarkHit[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const paths = new Map<string, string>()
  const pathText = (parentId?: string) => {
    if (!parentId) return ''
    let hit = paths.get(parentId)
    if (hit === undefined)
      paths.set(
        parentId,
        (hit = pathTo(index, parentId)
          .map((f) => f.title)
          .join(' / ')),
      )
    return hit
  }
  const found: (BookmarkHit & { score: number })[] = []
  for (const item of [...index.folders, ...index.links]) {
    const path = pathText(item.parentId)
    const host = item.url ? hostName(item.url) : ''
    let score = 0
    const titleRanges: Ranges = []
    const hostRanges: Ranges = []
    const all = words.every((word) => {
      const t = fuzzyMatch(word, item.title)
      const h = host ? fuzzyMatch(word, host) : null
      if (t) titleRanges.push(...t.ranges)
      if (h) hostRanges.push(...h.ranges)
      // The rest of the address and the folder path count only as exact text.
      const other = !t && !h && ((item.url ?? '').toLowerCase().includes(word) ? 20 : path.toLowerCase().includes(word) ? 10 : 0)
      const best = Math.max(t ? t.score * 2 : 0, h ? h.score : 0, other || 0)
      score += best
      return best > 0
    })
    if (all) found.push({ item, titleRanges, hostRanges, path, score })
  }
  return found.sort((a, b) => b.score - a.score || b.item.added - a.item.added).slice(0, limit)
}

export type BookmarkLayout = 'list' | 'twoPane'

/**
 * Chosen from the space the widget's content really has, not from the window. Every size has the same parts in the same
 * order; a wide one only trades the tabs for a folder sidebar.
 */
export const bookmarkLayout = (w: number, h: number): BookmarkLayout => (w >= 500 && h >= 250 ? 'twoPane' : 'list')
