import { CalendarClock, CalendarOff, LoaderCircle, RefreshCw } from 'lucide-react'
import { Button, cn, IconButton } from '@stilltab/ui'
import { groupByDay, nextUp, nextUpLine, type DayGroup, type Occurrence } from '@stilltab/core'
import { disconnect } from '@/features/widgets/connect/ConnectPanel'
import { useSecret } from '@/features/widgets/connect/useSecret'
import { useWidgetId } from '@/features/widgets/runtime/widgetId'
import { secrets } from '@/shared/platform/secrets'
import { useWorkspace } from '@/state/store'
import { requestOrigin } from '@/shared/platform/network'
import { CalendarSetup } from './CalendarSetup'
import { calendarSecret, feedCache, feedOrigin } from './feed'
import { setTopbarPref, useTopbarPref } from './topbarPref'
import { useCalendar } from './useCalendar'

const timeFmt = new Intl.DateTimeFormat([], { hour: 'numeric', minute: '2-digit' })
const dayFmt = new Intl.DateTimeFormat([], { weekday: 'long', month: 'short', day: 'numeric' })

const dayLabel = (g: DayGroup) => {
  if (g.offset === 0) return 'Today'
  if (g.offset === 1) return 'Tomorrow'
  const [y, m, d] = g.day.split('-').map(Number)
  return dayFmt.format(new Date(y, m - 1, d))
}

function EventRow({ o, past }: { o: Occurrence; past: boolean }) {
  return (
    <li className={cn('grid grid-cols-[4.25rem_minmax(0,1fr)] items-baseline gap-2 py-1.5', past && 'opacity-50')}>
      <span className="text-sm text-fg-muted tabular-nums">{o.allDay ? 'All day' : timeFmt.format(o.start)}</span>
      <span className="min-w-0">
        <span className="block truncate text-base text-fg" title={o.summary}>
          {o.summary}
        </span>
        {o.location && <span className="block truncate text-xs text-fg-subtle">{o.location}</span>}
      </span>
    </li>
  )
}

function Feed({ url, onDisconnect }: { url: string; onDisconnect: () => void }) {
  const cal = useCalendar(url)
  const groups = cal.upcoming ? groupByDay(cal.upcoming, cal.now) : undefined
  const next = cal.upcoming ? nextUp(cal.upcoming, cal.now) : undefined
  const topbar = useTopbarPref()

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {cal.needsPermission && (
        <div className="grid gap-2 rounded-field bg-surface-sunken p-3">
          <p className="text-sm text-fg">Stilltab no longer has access to this calendar’s website.</p>
          <Button
            size="sm"
            variant="primary"
            className="justify-self-start"
            onClick={async () => {
              const origin = feedOrigin(url)
              if (origin && (await requestOrigin(origin))) void cal.refresh()
            }}
          >
            Allow access
          </Button>
        </div>
      )}
      {cal.error && (
        <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-sm text-danger">
            {cal.error}
            {groups ? ' Showing the last saved copy.' : ''}
          </p>
          <Button size="sm" variant="secondary" onClick={() => void cal.refresh()} disabled={cal.loading}>
            Try again
          </Button>
        </div>
      )}
      {next && (
        <p className="flex items-center gap-2 rounded-field bg-surface-sunken px-3 py-2 text-sm text-fg">
          <CalendarClock size={15} className="shrink-0 text-fg-muted" aria-hidden />
          <span className="min-w-0 truncate" title={nextUpLine(next)}>
            {nextUpLine(next)}
          </span>
        </p>
      )}
      {!groups && !cal.error && !cal.needsPermission && (
        <p className="flex items-center gap-2 py-6 text-base text-fg-muted">
          <LoaderCircle size={16} className="animate-spin" /> Loading your calendar…
        </p>
      )}
      {groups && groups.length === 0 && (
        <div className="grid justify-items-center gap-1 px-1 py-4 text-center">
          <CalendarOff size={20} className="text-fg-subtle" aria-hidden />
          <p className="text-base text-fg">Nothing coming up.</p>
          <p className="text-sm text-fg-subtle">No events in the next 7 days. New ones appear here after the next refresh.</p>
        </div>
      )}
      {groups && groups.length > 0 && (
        <div className="grid max-h-72 gap-3 overflow-y-auto pr-1">
          {groups.map((g) => (
            <section key={g.day} aria-label={dayLabel(g)}>
              <h3 className="text-xs font-medium tracking-wide text-fg-subtle uppercase">{dayLabel(g)}</h3>
              <ul className="grid divide-y divide-line/60">
                {g.items.map((o, i) => (
                  <EventRow key={`${o.uid}-${o.start}-${i}`} o={o} past={!o.allDay && o.end <= cal.now} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <label className="flex items-center gap-2 text-xs text-fg-muted">
        <input type="checkbox" checked={topbar} onChange={(e) => setTopbarPref(e.target.checked)} />
        Show the next event in the top bar
      </label>
      <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
        <p
          className="min-w-0 truncate text-xs text-fg-subtle"
          title="The calendar address stays on this device and is not included in backups."
        >
          {cal.fetchedAt ? `Updated ${timeFmt.format(cal.fetchedAt)}` : ' '}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <IconButton size="sm" label="Refresh now" onClick={() => void cal.refresh()} disabled={cal.loading}>
            <RefreshCw size={14} className={cn(cal.loading && 'animate-spin')} />
          </IconButton>
          <Button size="sm" variant="ghost" onClick={onDisconnect}>
            Disconnect
          </Button>
        </div>
      </div>
    </div>
  )
}

/** Another Calendar widget reads from the same site: its access must not be handed back. */
const originShared = async (origin: string | undefined, self: string): Promise<boolean> => {
  if (!origin) return false
  const ids = useWorkspace.getState().enabled.filter((id) => id === 'calendar' || id.startsWith('calendar~'))
  for (const id of ids) {
    if (id === self) continue
    const other = await secrets.get(calendarSecret(id))
    if (other && feedOrigin(other) === origin) return true
  }
  return false
}

export function CalendarWidget() {
  const wid = useWidgetId('calendar')
  const [url, save] = useSecret(calendarSecret(wid))
  if (url === undefined) return null

  if (!url) {
    return <CalendarSetup onConnect={save} />
  }
  return (
    <Feed
      url={url}
      onDisconnect={() =>
        void (async () => {
          const origin = feedOrigin(url)
          await disconnect((await originShared(origin, wid)) ? undefined : origin, async () => {
            await feedCache.clear(url)
            await save(null)
          })
        })()
      }
    />
  )
}
