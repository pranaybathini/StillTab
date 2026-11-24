/** Turning a reverse-geocode answer into a short place label, and the fallback labels when there is no answer. */

export const NEAR_YOU = 'Near you'
const FALLBACKS = new Set([NEAR_YOU, 'My location'])

/** True for the labels used when no real name is known, so the name should be looked up again. */
export const isFallbackName = (name: string): boolean => FALLBACKS.has(name) || /^[-\d.]+°?[NS]?,\s*[-\d.]+/.test(name)

const clean = (v: unknown): string => (typeof v === 'string' ? v.trim().slice(0, 80) : '')

/**
 * "Area, City" from a BigDataCloud reverse-geocode-client response (`locality`, `city`, `principalSubdivision`,
 * `countryName`). Returns null when the response holds no usable name.
 */
export const placeNameFromReverse = (json: unknown): string | null => {
  if (!json || typeof json !== 'object') return null
  const j = json as Record<string, unknown>
  const locality = clean(j.locality)
  const city = clean(j.city)
  if (locality && city && locality.toLowerCase() !== city.toLowerCase()) return `${locality}, ${city}`
  const one = city || locality
  if (one) {
    const region = clean(j.principalSubdivision)
    return region && region.toLowerCase() !== one.toLowerCase() ? `${one}, ${region}` : one
  }
  return clean(j.principalSubdivision) || clean(j.countryName) || null
}

/** Label used when the lookup fails: never blank, never a precise position. */
export const fallbackPlaceName = (): string => NEAR_YOU

/** Round to ~1 km (two decimals): the only coordinates ever sent to the geocoder. */
export const roundCoord = (n: number): number => Math.round(n * 100) / 100
