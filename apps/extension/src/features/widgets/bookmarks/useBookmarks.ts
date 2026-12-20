import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { indexBookmarks, readWidgetData, writeWidgetData, type BookmarkIndex } from '@stilltab/core'
import {
  bookmarkTree,
  hasLinks,
  linksSupported,
  onBookmarksChanged,
  onPermissionsChanged,
  requestLinks,
} from '@/shared/platform/browserLinks'
import { DEMO_BOOKMARKS } from '@/features/demo/demoBookmarks'
import { isDemo } from '@/shared/platform/asset'
import { useWorkspace } from '@/state/store'

/** The indexed tree, kept in step with edits made anywhere in the browser. Reads only once access is granted. */
export function useBookmarkTree() {
  const supported = isDemo || linksSupported()
  const [granted, setGranted] = useState<boolean | undefined>(isDemo || undefined)
  const [index, setIndex] = useState<BookmarkIndex | undefined>(() => (isDemo ? indexBookmarks(DEMO_BOOKMARKS) : undefined))
  const check = useCallback(() => void hasLinks('bookmarks').then(setGranted), [])

  useEffect(() => {
    if (!supported || isDemo) return
    check()
    return onPermissionsChanged(check)
  }, [supported, check])

  useEffect(() => {
    if (isDemo) return
    if (!granted) return setIndex(undefined)
    let stale = false
    let timer = 0
    const read = () =>
      void bookmarkTree()
        .then((t) => !stale && setIndex(indexBookmarks(t)))
        .catch(() => !stale && check())
    read()
    // A sync or an import fires thousands of events: read once when they settle.
    const off = onBookmarksChanged(() => {
      window.clearTimeout(timer)
      timer = window.setTimeout(read, 120)
    })
    return () => {
      stale = true
      window.clearTimeout(timer)
      off()
    }
  }, [granted, check])

  const request = useCallback(async () => {
    const ok = await requestLinks(['bookmarks'])
    if (ok) check()
    return ok
  }, [check])

  return { supported, granted, index, request }
}

/** Favourites are addresses, so nothing is copied and they still match on another device. */
export function useFavourites() {
  const stored = useWorkspace((s) => readWidgetData(s.widgetData, 'bookmarks', 'favourites'))
  const favourites = Array.isArray(stored) ? stored.filter((u): u is string => typeof u === 'string') : []
  const set = useWorkspace((s) => s.set)
  const save = (next: string[]) => set('widgetData', writeWidgetData(useWorkspace.getState().widgetData, 'bookmarks', 'favourites', next))
  return {
    favourites,
    toggle: (url: string) => save(favourites.includes(url) ? favourites.filter((u) => u !== url) : [...favourites, url]),
    replace: (from: string, to: string) => favourites.includes(from) && save(favourites.map((u) => (u === from ? to : u))),
  }
}

/** Groups you chose, by address. Everything else is sorted by its website. */
export function useGroupChoices() {
  const stored = useWorkspace((s) => readWidgetData(s.widgetData, 'bookmarks', 'groups'))
  const chosen = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(stored && typeof stored === 'object' ? stored : {}).filter((e): e is [string, string] => typeof e[1] === 'string'),
      ),
    [stored],
  )
  const set = useWorkspace((s) => s.set)
  /** No name puts the address back where its website would. */
  const choose = (url: string, name?: string) => {
    const next = { ...chosen }
    if (name) next[url] = name
    else delete next[url]
    set('widgetData', writeWidgetData(useWorkspace.getState().widgetData, 'bookmarks', 'groups', next))
  }
  return { chosen, choose }
}

export type View = { kind: 'recent' } | { kind: 'groups'; name?: string } | { kind: 'folder'; id?: string }
type Local = { view: View; colors: Record<string, string>; icons?: boolean }
const KEY = 'stilltab:bookmarks-view'

const load = (): Local => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '') as Local
    if (v.view && v.colors && ['recent', 'groups', 'folder'].includes(v.view.kind)) return v
  } catch {
    /* nothing saved yet */
  }
  return { view: { kind: 'groups' }, colors: {} }
}

/** Where you were and folder colours. Folder ids differ between devices, so these stay on this one. */
export function useBookmarkPrefs() {
  const [local, setLocal] = useState(load)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(local))
    } catch {
      /* private mode: forgotten on reload */
    }
  }, [local])
  return {
    ...local,
    setView: useCallback((view: View) => setLocal((l) => ({ ...l, view })), []),
    setIcons: (icons: boolean) => setLocal((l) => ({ ...l, icons })),
    setColor: (id: string, color?: string) =>
      setLocal((l) => {
        const colors = { ...l.colors }
        if (color) colors[id] = color
        else delete colors[id]
        return { ...l, colors }
      }),
  }
}
