import { useEffect, useState } from 'react'
import type { DailyCredit } from '@stilltab/core'
import {
  dailyOnlineEvents,
  dailyRetryDelay,
  latestDailyPhoto,
  notifyDailyPhotoChange,
  onDailyPhotoChange,
  refreshDailyNow,
} from '@/shared/platform/dailyPhoto'

export type DailyPhotoView = { url: string | null; credit: DailyCredit | null; day: string | null }
const NONE: DailyPhotoView = { url: null, credit: null, day: null }

/**
 * The cached daily photo as an object URL (revoked when replaced or on unmount) with its credit.
 * Shows what is cached immediately and does not swap when a background refresh finishes: the new photo
 * appears on the next tab. It does load on its own if nothing was cached yet, and whenever the user
 * explicitly changes it (use now, skip, remove).
 * With `refresh`, also asks for today's photo once shortly after first paint, again when the network
 * returns, and after a failure's backoff.
 */
export function useDailyPhoto(active: boolean, refresh = false): DailyPhotoView {
  const [view, setView] = useState<DailyPhotoView>(NONE)
  const [version, setVersion] = useState(0)

  useEffect(() => (active ? onDailyPhotoChange(() => setVersion((v) => v + 1)) : undefined), [active])

  useEffect(() => {
    if (!active) return
    let stale = false
    let url: string | null = null
    void latestDailyPhoto().then((p) => {
      if (stale) return
      if (!p) return setView(NONE)
      url = URL.createObjectURL(p.blob)
      setView({ url, credit: p.credit, day: p.day })
    })
    return () => {
      stale = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [active, version])

  useEffect(() => {
    if (!active || !refresh) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const attempt = async () => {
      if (stopped) return
      const hadPhoto = (await latestDailyPhoto()) !== null
      const r = await refreshDailyNow()
      if (stopped) return
      if (r.status === 'fresh' && !hadPhoto) notifyDailyPhotoChange()
      const delay = r.status === 'failed' ? dailyRetryDelay() : null
      if (delay !== null && delay < 3_600_000) timer = setTimeout(() => void attempt(), delay)
    }
    // Never compete with first paint.
    const start = setTimeout(() => void attempt(), 1500)
    const onOnline = () => void attempt()
    dailyOnlineEvents.add(onOnline)
    return () => {
      stopped = true
      clearTimeout(start)
      if (timer) clearTimeout(timer)
      dailyOnlineEvents.remove(onOnline)
    }
  }, [active, refresh])

  return active ? view : NONE
}
