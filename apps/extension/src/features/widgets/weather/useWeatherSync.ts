import { useEffect, useRef } from 'react'
import { useWorkspace } from '@/state/store'
import { browserTimezone, isFallbackName, pickByTimezone, timezoneCity } from '@stilltab/core'
import { MOVED_DEGREES, refreshDevice } from '@/shared/platform/geolocation'
import { fetchForecast, reverseName, searchCities, STALE_MS } from './weatherApi'
import { useWeatherStatus } from './weatherStatus'

const RETRY_MS = 60_000

/** Keeps the forecast fresh for the chosen city. Mounted at app level. */
export const useWeatherSync = () => {
  const enabled = useWorkspace((s) => s.enabled.includes('weather'))
  const weather = useWorkspace((s) => s.weather)
  const patch = useWorkspace((s) => s.patchWeather)
  const inflight = useRef(false)

  // 0. First use: no place chosen yet, so guess the city from the browser's time zone (no permission needed).
  // Tried once per page; the user's own choice always replaces it.
  const guessed = useRef(false)
  useEffect(() => {
    if (!enabled || weather.place || guessed.current) return
    guessed.current = true
    const zone = browserTimezone()
    const city = timezoneCity(zone)
    if (!city) return
    searchCities(city)
      .then((results) => {
        const best = pickByTimezone(results, zone)
        if (best && !useWorkspace.getState().weather.place)
          patch({ place: { name: best.name, lat: best.lat, lon: best.lon, source: 'auto' } })
      })
      .catch(() => undefined)
  }, [enabled, weather.place, patch])

  // 0b. A place set from the device follows you: refresh the fix once per page (silent, no prompt).
  const followed = useRef(false)
  useEffect(() => {
    if (!enabled || weather.place?.source !== 'device' || followed.current) return
    followed.current = true
    void refreshDevice().then(async (fix) => {
      const cur = useWorkspace.getState().weather.place
      if (cur?.source !== 'device') return
      const target = fix && (Math.abs(fix.lat - cur.lat) > MOVED_DEGREES || Math.abs(fix.lon - cur.lon) > MOVED_DEGREES) ? fix : null
      // Look the name up only after moving ~2 km, or if an earlier lookup failed (placeholder name).
      if (!target && !isFallbackName(cur.name)) return
      const lat = target?.lat ?? cur.lat
      const lon = target?.lon ?? cur.lon
      const name = await reverseName(lat, lon)
      const now = useWorkspace.getState().weather.place
      if (now?.source !== 'device' || now.lat !== cur.lat || now.lon !== cur.lon) return
      // A failed lookup after moving gets the placeholder; for a place we have not left it changes nothing.
      if (!target && isFallbackName(name)) return
      patch({ place: { ...now, name, lat, lon }, ...(target ? { data: undefined } : {}) })
    })
  }, [enabled, weather.place?.source, patch])

  // 1. Fetch when the place or unit changes, or the data is older than 30 minutes.
  // After a failure, try again when the browser says it is back online, or after a minute.
  const attempt = useWeatherStatus((s) => s.attempt)
  useEffect(() => {
    const retry = () => useWeatherStatus.getState().retry()
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [])
  const place = weather.place
  const data = weather.data
  useEffect(() => {
    if (!enabled || !place) return
    const fresh =
      data && data.lat === place.lat && data.lon === place.lon && Date.now() - data.fetchedAt < STALE_MS && data.unit === weather.unit
    if (fresh || inflight.current) return
    inflight.current = true
    useWeatherStatus.getState().setFailed(false) // a new attempt (maybe for another city) starts clean
    fetchForecast(place, weather.unit)
      .then((d) => {
        useWeatherStatus.getState().setFailed(false)
        patch({ data: { ...d, unit: weather.unit } })
      })
      .catch(() => {
        useWeatherStatus.getState().setFailed(true)
        window.setTimeout(() => useWeatherStatus.getState().retry(), RETRY_MS)
      })
      .finally(() => (inflight.current = false))
  }, [enabled, place, data, weather.unit, patch, attempt])

  // 2. Refresh in the background while the tab stays open.
  useEffect(() => {
    if (!enabled) return
    const t = window.setInterval(() => {
      const w = useWorkspace.getState().weather
      if (w.place && w.data && Date.now() - w.data.fetchedAt > STALE_MS) patch({ data: { ...w.data, fetchedAt: 0 } })
    }, 5 * 60_000)
    return () => window.clearInterval(t)
  }, [enabled, patch])
}
