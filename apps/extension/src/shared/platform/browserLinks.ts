/**
 * Your own links for the palette and the shortcut picker: top sites and bookmarks.
 * Both permissions are optional and asked only from a click on "Allow" (never at install); once granted
 * they are read on demand and never stored or sent anywhere. Chrome only today; Edge shares the same
 * APIs, Firefox exposes `browser.*` and will need its own branch here.
 */
export type LinkKind = 'topSites' | 'bookmarks'
export type Link = { title: string; url: string; folder?: string }

type Perms = { request(q: { permissions: string[] }): Promise<boolean>; contains(q: { permissions: string[] }): Promise<boolean> }
type Node = { id?: string; parentId?: string; title: string; url?: string; children?: Node[] }
type BookmarkListener = (...args: unknown[]) => void
type BookmarkEvent = { addListener(listener: BookmarkListener): void; removeListener(listener: BookmarkListener): void }
type Api = {
  runtime?: { id?: string }
  permissions?: Perms & { onRemoved?: BookmarkEvent; onAdded?: BookmarkEvent }
  topSites?: { get(): Promise<{ title: string; url: string }[]> }
  bookmarks?: {
    search(q: string): Promise<Node[]>
    getRecent(n: number): Promise<Node[]>
    getTree(): Promise<Node[]>
    getChildren(id: string): Promise<Node[]>
    create(n: { parentId?: string; title: string; url?: string }): Promise<Node>
    update(id: string, changes: { title?: string; url?: string }): Promise<Node>
    move(id: string, to: { parentId?: string; index?: number }): Promise<Node>
    remove(id: string): Promise<void>
    removeTree(id: string): Promise<void>
    onImportEnded?: BookmarkEvent
    onCreated?: BookmarkEvent
    onChanged?: BookmarkEvent
    onMoved?: BookmarkEvent
    onRemoved?: BookmarkEvent
    onChildrenReordered?: BookmarkEvent
  }
}

/** Subscribe while displaying bookmarks so edits made in the browser appear immediately. */
export const onBookmarksChanged = (callback: () => void): (() => void) => {
  const api = chrome()?.bookmarks
  if (!api) return () => {}
  const listener: BookmarkListener = () => callback()
  const events = [api.onCreated, api.onChanged, api.onMoved, api.onRemoved, api.onChildrenReordered, api.onImportEnded].filter(
    (event): event is BookmarkEvent => !!event,
  )
  events.forEach((event) => event.addListener(listener))
  return () => events.forEach((event) => event.removeListener(listener))
}
const chrome = (): Api | undefined => {
  const c = (globalThis as { chrome?: Api }).chrome
  return c?.runtime?.id ? c : undefined
}

/** False in the plain web build, where there is nothing to ask for. */
export const linksSupported = (): boolean => !!chrome()?.permissions

export const hasLinks = async (kind: LinkKind): Promise<boolean> => {
  try {
    return (await chrome()?.permissions?.contains({ permissions: [kind] })) ?? false
  } catch {
    return false
  }
}

/** Must be called straight from a click. */
export const requestLinks = async (kinds: LinkKind[]): Promise<boolean> => {
  try {
    return (await chrome()?.permissions?.request({ permissions: kinds })) ?? false
  } catch {
    return false
  }
}

const usable = <T extends { url?: string }>(n: T): n is T & { url: string } => !!n.url && /^https?:\/\//i.test(n.url)
const toLink = (n: { title: string; url: string }): Link => ({ title: n.title || n.url, url: n.url })

export const topSites = async (): Promise<Link[]> => {
  try {
    return ((await chrome()?.topSites?.get()) ?? []).filter(usable).map(toLink)
  } catch {
    return []
  }
}

/** Folder names by id, so a bookmark can say where it lives. Chrome's root folders have no title and are left out. */
const folderNames = async (): Promise<Map<string, string>> => {
  const names = new Map<string, string>()
  try {
    const walk = (n: Node) => {
      if (!n.url && n.id && n.title) names.set(n.id, n.title)
      n.children?.forEach(walk)
    }
    ;((await chrome()?.bookmarks?.getTree()) ?? []).forEach(walk)
  } catch {
    /* folders are a nicety: without them rows just show the site */
  }
  return names
}

/** Bookmarks matching `query` (title or address); with no query, the most recent ones. Folders are skipped. */
export const bookmarks = async (query: string, limit = 40): Promise<Link[]> => {
  try {
    const b = chrome()?.bookmarks
    if (!b) return []
    const [nodes, names] = await Promise.all([query.trim() ? b.search(query.trim()) : b.getRecent(limit), folderNames()])
    return nodes
      .filter(usable)
      .slice(0, limit)
      .map((n) => ({ ...toLink(n), folder: n.parentId ? names.get(n.parentId) : undefined }))
  } catch {
    return []
  }
}

export type Entry = { kind: 'folder'; id: string; title: string } | ({ kind: 'link' } & Link)

/** What is directly inside a bookmarks folder (no id: the top level, such as "Bookmarks bar"). Folders come first. */
export const bookmarkFolder = async (id?: string): Promise<Entry[]> => {
  try {
    const b = chrome()?.bookmarks
    if (!b) return []
    const nodes = id ? await b.getChildren(id) : ((await b.getTree())[0]?.children ?? [])
    const folders = nodes
      .filter((n) => !n.url && n.id)
      .map((n): Entry => ({ kind: 'folder', id: n.id!, title: n.title || 'Untitled folder' }))
    const links = nodes.filter(usable).map((n): Entry => ({ kind: 'link', ...toLink(n) }))
    return [...folders, ...links]
  } catch {
    return []
  }
}

/** The whole tree in one read; the widget indexes it once per change. */
export const bookmarkTree = async (): Promise<Node[]> => (await chrome()?.bookmarks?.getTree()) ?? []

/** Changes go straight to the browser's own bookmarks, under the same permission. */
export const editBookmarks = () => chrome()?.bookmarks

/** Also tells the widget when access is taken back from Chrome's settings. */
export const onPermissionsChanged = (callback: () => void): (() => void) => {
  const p = chrome()?.permissions
  const events = [p?.onRemoved, p?.onAdded].filter((e): e is BookmarkEvent => !!e)
  events.forEach((e) => e.addListener(callback))
  return () => events.forEach((e) => e.removeListener(callback))
}
