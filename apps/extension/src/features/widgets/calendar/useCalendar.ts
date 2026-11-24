import { useCallback, useEffect, useMemo, useState } from 'react'
import { upcomingEvents, type Occurrence } from '@stilltab/core'
import { hasOrigin } from '@/shared/platform/network'
import { eventsFrom, feedCache, feedOrigin, FEED_TTL_MS, loadFeed } from './feed'

export const DAYS_AHEAD = 7

type State = {
  text?: string
  fetchedAt?: number
  loading: boolean
  /** A message to show; with `text` present the saved copy is still shown beside it. */
  error?: string
  needsPermission?: boolean
}

/** The feed for `url`: cached for 15 minutes, refreshed while the tab stays open, kept (marked stale) if a refresh fails. */
export function useCalendar(url: string) {
  const [state, setState] = useState<State>({ loading: true })
  const [now, setNow] = useState(() => Date.now())

  const refresh = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: undefined, needsPermission: false }))
    const origin = feedOrigin(url)
    if (origin && !(await hasOrigin(origin))) {
      return setState((s) => ({ ...s, loading: false, needsPermission: true }))
    }
    try {
      const text = await loadFeed(url)
      await feedCache.set(url, text)
      setNow(Date.now())
      setState({ text, fetchedAt: Date.now(), loading: false })
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e instanceof Error ? e.message : 'Couldn’t load the calendar.' }))
    }
  }, [url])

  useEffect(() => {
    let live = true
    void feedCache.get(url).then((c) => {
      if (!live) return
      if (c) setState({ text: c.text, fetchedAt: c.fetchedAt, loading: c.stale })
      if (!c || c.stale) void refresh()
    })
    const timer = window.setInterval(() => document.visibilityState === 'visible' && void refresh(), FEED_TTL_MS)
    return () => {
      live = false
      window.clearInterval(timer)
    }
  }, [url, refresh])

  const events = useMemo(() => (state.text ? eventsFrom(state.text) : undefined), [state.text])
  const upcoming: Occurrence[] | undefined = useMemo(() => (events ? upcomingEvents(events, now, DAYS_AHEAD) : undefined), [events, now])
  return { ...state, upcoming, now, refresh }
}
