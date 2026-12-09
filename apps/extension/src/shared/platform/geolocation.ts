/**
 * Precise location for the weather widget, only ever from the user's tap on "Use my location".
 * The `geolocation` permission is declared in the manifest (Chrome does not allow it as optional); it is only used on that tap.
 * Only the coordinates go to Open-Meteo, to fetch the forecast.
 */
export type DeviceFix = { lat: number; lon: number }
export type DeviceFailure = 'denied' | 'unavailable' | 'timeout'

const ask = (opts: PositionOptions) =>
  new Promise<DeviceFix>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: round(p.coords.latitude), lon: round(p.coords.longitude) }),
      (e) => {
        // Kept for support: the browser's own reason (e.g. "Network location provider ... error", "CoreLocation") is the only clue.
        // Debug level: a timeout or "unavailable" is handled (the widget falls back to a network lookup), so it is not an error.
        console.debug('[stilltab] geolocation failed', e.code, e.message)
        reject((e.code === e.PERMISSION_DENIED ? 'denied' : e.code === 3 ? 'timeout' : 'unavailable') satisfies DeviceFailure)
      },
      opts,
    ),
  )

/**
 * Where the device is now. A fresh fix is asked for first (the person tapped because they want where they are now, not a
 * cached one). If the browser cannot produce one in time, the position it last knew (up to an hour old) is used rather than
 * nothing. A "no" from the person is final and is never retried.
 */
export const locateDevice = async (): Promise<DeviceFix> => {
  if (!navigator.geolocation) throw 'unavailable' satisfies DeviceFailure
  try {
    return await ask({ enableHighAccuracy: false, timeout: 8_000, maximumAge: 0 })
  } catch (failure) {
    if (failure === 'denied') throw failure
    try {
      // A cached position answers at once or not at all, so a short wait is enough before the network fallback takes over.
      return await ask({ enableHighAccuracy: false, timeout: 2_000, maximumAge: 60 * 60_000 })
    } catch {
      throw failure
    }
  }
}

/** Two decimals (~1 km) is plenty for weather and avoids storing a precise position. */
const round = (n: number) => Math.round(n * 100) / 100

/** Silent refresh for a place already set from the device: never asks, and gives up if the browser says no. */
export const refreshDevice = async (): Promise<DeviceFix | null> => {
  return new Promise((resolve) =>
    navigator.geolocation
      ? navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: round(pos.coords.latitude), lon: round(pos.coords.longitude) }),
          () => resolve(null),
          { enableHighAccuracy: false, timeout: 8_000, maximumAge: 5 * 60_000 },
        )
      : resolve(null),
  )
}

/** Roughly 2 km: below this a new fix is noise, above it the user has moved and the forecast should follow. */
export const MOVED_DEGREES = 0.02
