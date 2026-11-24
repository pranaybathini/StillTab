/**
 * Precise location for the weather widget, only ever from the user's tap on "Use my location".
 * The permission is optional (never asked at install); the browser then asks for the location itself.
 * Only the coordinates go to Open-Meteo, to fetch the forecast.
 */
export type DeviceFix = { lat: number; lon: number }
export type DeviceFailure = 'denied' | 'unavailable'

type Perms = { request(q: { permissions: string[] }): Promise<boolean>; contains(q: { permissions: string[] }): Promise<boolean> }
const perms = (): Perms | undefined => (globalThis as { chrome?: { permissions?: Perms } }).chrome?.permissions

export const locateDevice = async (): Promise<DeviceFix> => {
  const p = perms()
  // Called straight from the click, so the request is the first thing that happens.
  if (p) {
    const granted = await p.request({ permissions: ['geolocation'] }).catch(() => false)
    if (!granted) throw 'denied' satisfies DeviceFailure
  }
  return new Promise((resolve, reject) =>
    navigator.geolocation
      ? navigator.geolocation.getCurrentPosition(
          (p) => resolve({ lat: round(p.coords.latitude), lon: round(p.coords.longitude) }),
          (e) => reject((e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable') satisfies DeviceFailure),
          { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
        )
      : reject('unavailable' satisfies DeviceFailure),
  )
}

/** Two decimals (~1 km) is plenty for weather and avoids storing a precise position. */
const round = (n: number) => Math.round(n * 100) / 100

/** Silent refresh for a place already set from the device: never prompts, only runs if the permission is already granted. */
export const refreshDevice = async (): Promise<DeviceFix | null> => {
  const p = perms()
  if (p && !(await p.contains({ permissions: ['geolocation'] }).catch(() => false))) return null
  return new Promise((resolve) =>
    navigator.geolocation
      ? navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: round(pos.coords.latitude), lon: round(pos.coords.longitude) }),
          () => resolve(null),
          { enableHighAccuracy: false, timeout: 8_000, maximumAge: 30 * 60_000 },
        )
      : resolve(null),
  )
}

/** Roughly 2 km: below this a new fix is noise, above it the user has moved and the forecast should follow. */
export const MOVED_DEGREES = 0.02
