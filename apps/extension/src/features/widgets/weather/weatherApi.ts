import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { fallbackPlaceName, placeNameFromReverse, roundCoord, type WeatherData, type WeatherPlace } from '@stilltab/core'

/**
 * Live weather from Open-Meteo (free, no key, no account). The place is always
 * typed by the user (geocoded by Open-Meteo) or, if they tap "Use my location", the device fix.
 * Sent to Open-Meteo: the typed city text, then the chosen place's coordinates.
 * Sent to BigDataCloud (reverse geocoding, device places only): the coordinates rounded to ~1 km, nothing else.
 * Also BigDataCloud, only when the device cannot give a position and the person tapped "Use my location": a request with
 * no coordinates, which it answers from the request's IP address (the same address every request already shows it).
 */

export const STALE_MS = 30 * 60_000
const FORECAST_TIMEOUT_MS = 10_000
const SEARCH_TIMEOUT_MS = 10_000

export type CityResult = { id: number; name: string; detail: string; lat: number; lon: number; timezone?: string }

export const searchCities = async (q: string, signal?: AbortSignal): Promise<CityResult[]> => {
  if (q.trim().length < 2) return []
  const timeout = AbortSignal.timeout(SEARCH_TIMEOUT_MS)
  const r = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=6&language=en&format=json`,
    { signal: signal ? AbortSignal.any([signal, timeout]) : timeout },
  )
  if (!r.ok) throw new Error('City search is unavailable right now.')
  const j = await r.json()
  return (j.results ?? []).map(
    (c: { id: number; name: string; admin1?: string; country?: string; latitude: number; longitude: number; timezone?: string }) => ({
      id: c.id,
      name: c.name,
      detail: [c.admin1, c.country].filter(Boolean).join(', '),
      lat: c.latitude,
      lon: c.longitude,
      timezone: c.timezone,
    }),
  )
}

/** BigDataCloud's key-free, browser-intended endpoint (api.bigdatacloud.net 307-redirects here, so we call it directly). */
const REVERSE_URL = 'https://api-bdc.io/data/reverse-geocode-client'

/** "Area, City" for a position, or "Near you" when offline or the service fails. Never throws. */
export const reverseName = async (lat: number, lon: number, signal?: AbortSignal): Promise<string> => {
  try {
    const q = new URLSearchParams({ latitude: String(roundCoord(lat)), longitude: String(roundCoord(lon)), localityLanguage: 'en' })
    const r = await fetch(`${REVERSE_URL}?${q}`, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
    if (!r.ok) return fallbackPlaceName()
    return placeNameFromReverse(await r.json()) ?? fallbackPlaceName()
  } catch {
    return fallbackPlaceName()
  }
}

/**
 * Approximate place from the network (IP address) for when the device cannot give a position. Roughly city-level, so callers
 * must present it as approximate. Null on any failure; never throws.
 */
export const locateByNetwork = async (signal?: AbortSignal): Promise<{ lat: number; lon: number; name: string } | null> => {
  try {
    const timeout = AbortSignal.timeout(SEARCH_TIMEOUT_MS)
    const r = await fetch(`${REVERSE_URL}?localityLanguage=en`, {
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
    if (!r.ok) return null
    const j = await r.json()
    if (typeof j?.latitude !== 'number' || typeof j?.longitude !== 'number') return null
    if (!Number.isFinite(j.latitude) || !Number.isFinite(j.longitude)) return null
    return { lat: roundCoord(j.latitude), lon: roundCoord(j.longitude), name: placeNameFromReverse(j) ?? fallbackPlaceName() }
  } catch {
    return null
  }
}

export const fetchForecast = async (place: WeatherPlace, unit: 'c' | 'f'): Promise<Omit<WeatherData, 'unit'>> => {
  const params = new URLSearchParams({
    latitude: String(place.lat),
    longitude: String(place.lon),
    current: 'temperature_2m,weather_code,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
    forecast_days: '5',
    temperature_unit: unit === 'f' ? 'fahrenheit' : 'celsius',
  })
  // A request that never answers must not block every later attempt.
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal: AbortSignal.timeout(FORECAST_TIMEOUT_MS) })
  if (!r.ok) throw new Error('Weather is unavailable right now.')
  const j = await r.json()
  const d = j.daily
  return {
    fetchedAt: Date.now(),
    lat: place.lat,
    lon: place.lon,
    temp: Math.round(j.current.temperature_2m),
    code: j.current.weather_code,
    isDay: j.current.is_day === 1,
    high: Math.round(d.temperature_2m_max[0]),
    low: Math.round(d.temperature_2m_min[0]),
    days: d.time.slice(1, 5).map((date: string, i: number) => ({
      date,
      code: d.weather_code[i + 1],
      high: Math.round(d.temperature_2m_max[i + 1]),
      low: Math.round(d.temperature_2m_min[i + 1]),
    })),
  }
}

/** WMO weather codes → words and an icon. */
export const describe = (code: number, isDay = true): { label: string; icon: LucideIcon } => {
  if (code === 0) return { label: isDay ? 'Clear' : 'Clear night', icon: isDay ? Sun : Moon }
  if (code === 1) return { label: 'Mostly clear', icon: isDay ? Sun : Moon }
  if (code === 2) return { label: 'Partly cloudy', icon: isDay ? CloudSun : CloudMoon }
  if (code === 3) return { label: 'Overcast', icon: Cloud }
  if (code === 45 || code === 48) return { label: 'Fog', icon: CloudFog }
  if (code >= 51 && code <= 57) return { label: 'Drizzle', icon: CloudDrizzle }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { label: code >= 80 ? 'Showers' : 'Rain', icon: CloudRain }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { label: 'Snow', icon: CloudSnow }
  if (code >= 95) return { label: 'Thunderstorms', icon: CloudLightning }
  return { label: 'Cloudy', icon: Cloud }
}

export const weekday = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' })
