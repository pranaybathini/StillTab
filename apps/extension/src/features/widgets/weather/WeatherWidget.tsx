import { useEffect, useState } from 'react'
import { LoaderCircle, LocateFixed, MapPin, Search } from 'lucide-react'
import { cn, Segmented } from '@stilltab/ui'
import { fallbackPlaceName, isFallbackName } from '@stilltab/core'
import { useWeatherStatus } from './weatherStatus'
import { describe, locateByNetwork, reverseName, searchCities, weekday, type CityResult } from './weatherApi'
import { useWorkspace } from '@/state/store'
import { locateDevice } from '@/shared/platform/geolocation'

function UseMyLocation({ onDone }: { onDone?: () => void }) {
  const patch = useWorkspace((s) => s.patchWeather)
  const [state, setState] = useState<'idle' | 'busy' | 'denied' | 'unavailable' | 'timeout'>('idle')
  const go = () => {
    setState('busy')
    locateDevice()
      .then((fix) => {
        // Switch place now so the forecast loads straight away; the name lookup can be slow and only fills in the label.
        patch({ place: { name: fallbackPlaceName(), lat: fix.lat, lon: fix.lon, source: 'device' }, data: undefined })
        onDone?.()
        void reverseName(fix.lat, fix.lon).then((name) => {
          const now = useWorkspace.getState().weather.place
          if (now?.source === 'device' && now.lat === fix.lat && now.lon === fix.lon && !isFallbackName(name))
            patch({ place: { ...now, name } })
        })
      })
      .catch(async (e) => {
        if (e === 'denied') return setState('denied')
        // The browser could not produce a position (Location Services off, no signal, VPN...). Fall back to an approximate
        // place from the network so the tap still does something useful; shown with "~" because it is only city-level.
        const approx = await locateByNetwork()
        if (approx) {
          patch({ place: { name: approx.name, lat: approx.lat, lon: approx.lon, source: 'auto' }, data: undefined })
          setState('idle')
          onDone?.()
        } else setState(e === 'timeout' ? 'timeout' : 'unavailable')
      })
  }
  return (
    <div className="grid gap-1">
      <button
        type="button"
        onClick={go}
        disabled={state === 'busy'}
        className="flex h-9 w-full items-center justify-start gap-2 whitespace-nowrap rounded-field bg-surface-sunken px-3 text-left text-sm text-fg-muted hover:bg-surface-hover hover:text-fg disabled:opacity-60"
      >
        {state === 'busy' ? <LoaderCircle size={15} className="shrink-0 animate-spin" /> : <LocateFixed size={15} className="shrink-0" />}
        <span className="truncate">Use my location (more accurate)</span>
      </button>
      {state === 'denied' && <p className="px-3 text-xs text-fg-subtle">Location was not allowed. Search for a city instead.</p>}
      {state === 'timeout' && (
        <p className="px-3 text-xs text-fg-subtle">Finding your location took too long. Try again, or search for a city.</p>
      )}
      {state === 'unavailable' && (
        <p className="px-3 text-xs text-fg-subtle">
          Couldn’t find your location. On a Mac, turn on Location Services for Chrome (System Settings → Privacy & Security), check your
          connection, or search for a city.
        </p>
      )}
    </div>
  )
}

function CitySearch({ onDone }: { onDone?: () => void }) {
  const patch = useWorkspace((s) => s.patchWeather)
  const [q, setQ] = useState('')
  const [results, setResults] = useState<CityResult[]>([])
  const [active, setActive] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  useEffect(() => {
    const ctrl = new AbortController()
    const t = window.setTimeout(() => {
      if (q.trim().length < 2) return setResults([])
      setBusy(true)
      setError(undefined)
      searchCities(q, ctrl.signal)
        .then((r) => {
          setResults(r)
          setActive(0)
          if (r.length === 0) setError(`No places called “${q.trim()}”.`)
        })
        .catch((e) => e.name !== 'AbortError' && setError('Couldn’t search right now. Check your connection.'))
        .finally(() => setBusy(false))
    }, 250)
    return () => (ctrl.abort(), window.clearTimeout(t))
  }, [q])

  const choose = (c: CityResult) => {
    patch({ place: { name: c.name, lat: c.lat, lon: c.lon, source: 'manual' }, data: undefined })
    onDone?.()
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
      <div className="flex h-10 items-center gap-2 rounded-field bg-surface-sunken px-3 focus-within:bg-surface-hover">
        {busy ? (
          <LoaderCircle size={15} className="shrink-0 animate-spin text-fg-subtle" />
        ) : (
          <Search size={15} className="shrink-0 text-fg-subtle" />
        )}
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((i) => Math.min(i + 1, results.length - 1))
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((i) => Math.max(i - 1, 0))
            }
            if (e.key === 'Enter' && results[active]) choose(results[active])
          }}
          placeholder="Search for a city"
          aria-label="Search for a city"
          className="h-full min-w-0 flex-1 bg-transparent text-base text-fg placeholder:text-fg-subtle outline-none focus-visible:outline-none"
        />
      </div>
      {results.length > 0 && (
        <ul role="listbox" aria-label="Cities" className="grid">
          {results.map((c, i) => (
            <li key={c.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onPointerEnter={() => setActive(i)}
                onClick={() => choose(c)}
                className={cn(
                  'flex w-full min-w-0 items-baseline gap-2 rounded-[10px] px-2.5 py-2 text-left',
                  i === active && 'bg-surface-hover',
                )}
              >
                <span className="shrink-0 text-base text-fg">{c.name}</span>
                <span className="min-w-0 truncate text-sm text-fg-subtle">{c.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="px-1 text-sm text-fg-subtle">{error}</p>}
    </div>
  )
}

export function WeatherWidget() {
  const weather = useWorkspace((s) => s.weather)
  const patch = useWorkspace((s) => s.patchWeather)
  const [changing, setChanging] = useState(false)
  const failed = useWeatherStatus((s) => s.failed)
  const retry = useWeatherStatus((s) => s.retry)
  const { place, data } = weather

  if (!place || changing) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
        {!place && <p className="text-sm text-fg-muted">Looking for your city… or choose one to see its weather.</p>}
        <UseMyLocation onDone={() => setChanging(false)} />
        <CitySearch onDone={() => setChanging(false)} />
        {place && (
          <button
            type="button"
            onClick={() => setChanging(false)}
            className="justify-self-start rounded-md px-1 py-1 text-sm text-fg-subtle hover:text-fg"
          >
            Keep {place.name}
          </button>
        )}
      </div>
    )
  }

  if (!data) {
    return failed ? (
      <div className="grid justify-items-start gap-2 py-4 text-base text-fg-muted">
        <p>Couldn’t load the forecast for {place.name}. Trying again soon.</p>
        <button type="button" onClick={retry} className="rounded-md bg-surface-sunken px-3 py-1.5 text-sm text-fg hover:bg-surface-hover">
          Try again
        </button>
        <button type="button" onClick={() => setChanging(true)} className="rounded-md px-1 py-1 text-sm text-fg-subtle hover:text-fg">
          Change city
        </button>
      </div>
    ) : (
      <p className="flex items-center gap-2 py-6 text-base text-fg-muted">
        <LoaderCircle size={16} className="animate-spin" /> Getting the forecast for {place.name}…
      </p>
    )
  }

  const now = describe(data.code, data.isDay)
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => setChanging(true)}
            title={place.source === 'auto' ? 'Guessed from your time zone. Tap to set your exact location.' : 'Change location'}
            className="-ml-1 flex max-w-full items-center gap-1.5 rounded-md px-1 text-base text-fg hover:bg-surface-sunken"
          >
            <span className="truncate">{place.source === 'auto' ? `~ ${place.name}` : place.name}</span>
          </button>
          <p className="text-sm text-fg-subtle">
            {now.label}, {data.high}° / {data.low}°
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-fg">
          <now.icon size={26} strokeWidth={1.5} className="text-fg-muted" />
          <span className="font-display text-xl leading-none" style={{ fontVariationSettings: "'opsz' 48, 'SOFT' 100", fontWeight: 350 }}>
            {data.temp}°
          </span>
        </div>
      </div>
      {place.source === 'auto' && <UseMyLocation />}
      <button
        type="button"
        onClick={() => setChanging(true)}
        className="flex h-9 w-full items-center justify-start gap-2 whitespace-nowrap rounded-field bg-surface-sunken px-3 text-left text-sm text-fg-muted hover:bg-surface-hover hover:text-fg"
      >
        <MapPin size={15} className="shrink-0" />
        <span className="truncate">{place.source === 'auto' ? 'Set my city manually' : 'Change location'}</span>
      </button>
      <ul className="grid grid-cols-4 gap-1">
        {data.days.map((d) => {
          const w = describe(d.code)
          return (
            <li key={d.date} className="grid justify-items-center gap-1.5 rounded-field bg-surface-sunken py-2.5" title={w.label}>
              <span className="text-xs text-fg-muted">{weekday(d.date)}</span>
              <w.icon size={16} strokeWidth={1.6} className="text-fg-muted" aria-label={w.label} />
              <span className="text-sm text-fg tabular-nums">
                {d.high}° <span className="text-fg-subtle">{d.low}°</span>
              </span>
            </li>
          )
        })}
      </ul>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-fg-subtle">Forecast by Open-Meteo</p>
        <div className="w-24">
          <Segmented
            label="Temperature unit"
            size="sm"
            value={weather.unit}
            onChange={(u) => patch({ unit: u })}
            options={[
              { value: 'c', label: '°C' },
              { value: 'f', label: '°F' },
            ]}
          />
        </div>
      </div>
    </div>
  )
}
