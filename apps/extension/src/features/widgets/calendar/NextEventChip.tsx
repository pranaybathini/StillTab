import { useEffect, useState } from 'react'
import { CalendarClock } from 'lucide-react'
import { nextUp, nextUpLine } from '@stilltab/core'
import { useSecret } from '@/features/widgets/connect/useSecret'
import { useCalendar } from './useCalendar'
import { useTopbarPref } from './topbarPref'

function Chip({ url }: { url: string }) {
  const cal = useCalendar(url)
  // Re-evaluate every 30 s so "in 12 min" stays honest while the tab sits open.
  const [tick, setTick] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setTick(Date.now()), 30_000)
    return () => window.clearInterval(t)
  }, [])
  const n = cal.upcoming ? nextUp(cal.upcoming, Math.max(tick, cal.now)) : undefined
  if (!n) return null
  const line = nextUpLine(n)
  return (
    <p
      className="st-canvas-text flex h-9 max-w-[16rem] items-center gap-2 rounded-full px-3 text-sm text-canvas-muted"
      title={line}
      aria-label={`Next event: ${line}`}
    >
      <CalendarClock size={15} strokeWidth={1.7} aria-hidden className="shrink-0" />
      <span className="truncate">{line}</span>
    </p>
  )
}

/** Compact "next event" line for the top bar. Renders nothing unless a calendar is connected and the user turned it on. */
export function NextEventChip() {
  const on = useTopbarPref()
  const [url] = useSecret('calendar-feed')
  if (!on || !url) return null
  return <Chip url={url} />
}
