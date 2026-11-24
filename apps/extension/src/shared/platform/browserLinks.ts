/**
 * Your own links for the palette and the shortcut picker: top sites and bookmarks.
 * Both permissions are optional and asked only from a click on "Allow" (never at install); once granted
 * they are read on demand and never stored or sent anywhere. Chrome only today; Edge shares the same
 * APIs, Firefox exposes `browser.*` and will need its own branch here.
 */
export type LinkKind = 'topSites' | 'bookmarks'
export type Link = { title: string; url: string }

type Perms = { request(q: { permissions: string[] }): Promise<boolean>; contains(q: { permissions: string[] }): Promise<boolean> }
type Node = { title: string; url?: string }
type Api = {
  runtime?: { id?: string }
  permissions?: Perms
  topSites?: { get(): Promise<{ title: string; url: string }[]> }
  bookmarks?: { search(q: string): Promise<Node[]>; getRecent(n: number): Promise<Node[]> }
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

const usable = (n: { title: string; url?: string }): n is { title: string; url: string } => !!n.url && /^https?:\/\//i.test(n.url)
const toLink = (n: { title: string; url: string }): Link => ({ title: n.title || n.url, url: n.url })

export const topSites = async (): Promise<Link[]> => {
  try {
    return ((await chrome()?.topSites?.get()) ?? []).filter(usable).map(toLink)
  } catch {
    return []
  }
}

/** Bookmarks matching `query` (title or address); with no query, the most recent ones. Folders are skipped. */
export const bookmarks = async (query: string, limit = 25): Promise<Link[]> => {
  try {
    const b = chrome()?.bookmarks
    if (!b) return []
    const nodes = query.trim() ? await b.search(query.trim()) : await b.getRecent(limit)
    return nodes.filter(usable).slice(0, limit).map(toLink)
  } catch {
    return []
  }
}
