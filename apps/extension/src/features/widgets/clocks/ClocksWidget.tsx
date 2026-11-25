import { offsetLabel, writeWidgetData } from '@stilltab/core'
import { useWidgetId } from '@/features/widgets/runtime/widgetId'
import { Select, useNow } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'

export const CITY_ZONES: Record<string, string> = {
  London: 'Europe/London',
  'New York': 'America/New_York',
  'San Francisco': 'America/Los_Angeles',
  Tokyo: 'Asia/Tokyo',
  Mumbai: 'Asia/Kolkata',
  Berlin: 'Europe/Berlin',
  Sydney: 'Australia/Sydney',
  Singapore: 'Asia/Singapore',
  Dubai: 'Asia/Dubai',
  'São Paulo': 'America/Sao_Paulo',
}

export function ClocksWidget() {
  const wid = useWidgetId('clocks')
  // The first World clocks keeps its cities in the workspace; extra copies keep theirs in their own bucket.
  const shared = useWorkspace((s) => s.clockCities)
  const own = useWorkspace((s) => s.widgetData[wid]?.cities)
  const cities =
    wid === 'clocks' ? shared : Array.isArray(own) ? own.filter((c): c is string => typeof c === 'string' && c in CITY_ZONES) : []
  const setCities = (next: string[]) =>
    wid === 'clocks'
      ? set('clockCities', next)
      : set('widgetData', writeWidgetData(useWorkspace.getState().widgetData, wid, 'cities', next))
  const hour12 = useWorkspace((s) => s.hour12)
  const set = useWorkspace((s) => s.set)
  const now = useNow(30_000)
  const available = Object.keys(CITY_ZONES).filter((c) => !cities.includes(c))

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-1">
      <ul className="grid">
        {cities.map((city) => {
          const zone = CITY_ZONES[city]
          const time = now.toLocaleTimeString(undefined, {
            timeZone: zone,
            hour: hour12 ? 'numeric' : '2-digit',
            minute: '2-digit',
            hour12,
          })
          const hour = Number(now.toLocaleString('en-US', { timeZone: zone, hour: 'numeric', hour12: false }))
          const night = hour < 7 || hour >= 21
          return (
            <li key={city} className="group flex items-baseline justify-between gap-3 border-b border-line py-2.5 last:border-0">
              <div className="min-w-0">
                <p className="truncate text-base text-fg">{city}</p>
                <p className="text-sm text-fg-subtle first-letter:uppercase">
                  {offsetLabel(zone, now)}
                  {night ? ', night' : ''}
                </p>
              </div>
              <div className="flex items-baseline gap-2">
                <button
                  type="button"
                  onClick={() => setCities(cities.filter((c) => c !== city))}
                  className="text-xs text-fg-subtle opacity-0 hover:text-fg group-hover:opacity-100 focus-visible:opacity-100"
                >
                  Remove
                </button>
                <span
                  className="font-display text-lg leading-none text-fg tabular-nums"
                  style={{ fontVariationSettings: "'opsz' 48, 'SOFT' 100", fontWeight: 350 }}
                >
                  {time}
                </span>
              </div>
            </li>
          )
        })}
      </ul>
      {available.length > 0 && cities.length < 5 && (
        <div className="mt-1">
          <Select
            label="Add a city"
            hideLabel
            size="sm"
            value=""
            placeholder="Add a city…"
            onChange={(c) => setCities([...cities, c])}
            options={available.map((c) => ({
              value: c,
              label: c,
              hint: now.toLocaleTimeString(undefined, { timeZone: CITY_ZONES[c], hour: 'numeric', minute: '2-digit', hour12 }),
            }))}
          />
        </div>
      )}
    </div>
  )
}
