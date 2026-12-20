import { useCallback, useEffect, useState } from 'react'
import {
  bookmarks,
  hasLinks,
  linksSupported,
  onBookmarksChanged,
  requestLinks,
  topSites,
  type Link,
  type LinkKind,
} from '@/shared/platform/browserLinks'

export type LinkGrants = Record<LinkKind, boolean>
const NONE: LinkGrants = { topSites: false, bookmarks: false }

/**
 * Top sites and bookmarks for pickers. Does nothing while `active` is false. Reads only what is already granted;
 * `request` (call it from a click) asks for what is missing. Bookmark searches are debounced and stale answers dropped.
 */
export function useLinks(active: boolean, query: string) {
  const [grants, setGrants] = useState<LinkGrants>(NONE)
  const [top, setTop] = useState<Link[]>([])
  const [found, setFound] = useState<Link[]>([])
  const [bookmarkRevision, setBookmarkRevision] = useState(0)
  const supported = linksSupported()

  const refresh = useCallback(async () => {
    const [t, b] = await Promise.all([hasLinks('topSites'), hasLinks('bookmarks')])
    setGrants({ topSites: t, bookmarks: b })
    if (t) setTop(await topSites())
  }, [])

  useEffect(() => {
    if (active && supported) void refresh()
  }, [active, supported, refresh])

  useEffect(() => {
    if (!active || !grants.bookmarks) return
    return onBookmarksChanged(() => setBookmarkRevision((revision) => revision + 1))
  }, [active, grants.bookmarks])

  useEffect(() => {
    if (!active || !grants.bookmarks) {
      setFound([])
      return
    }
    let stale = false
    const t = window.setTimeout(() => void bookmarks(query).then((r) => !stale && setFound(r)), query.trim() ? 180 : 0)
    return () => {
      stale = true
      window.clearTimeout(t)
    }
  }, [active, grants.bookmarks, query, bookmarkRevision])

  const request = useCallback(async () => {
    const missing = (['topSites', 'bookmarks'] as const).filter((k) => !grants[k])
    if (!missing.length) return true
    const ok = await requestLinks(missing)
    if (ok) await refresh()
    return ok
  }, [grants, refresh])

  return { supported, grants, top, found, request, missing: supported && !(grants.topSites && grants.bookmarks) }
}
