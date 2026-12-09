import { afterEach, describe, expect, it, vi } from 'vitest'
import { locateDevice, refreshDevice } from './geolocation'

afterEach(() => vi.unstubAllGlobals())

/** A fake browser location service that records the options each request was made with. */
const fake = () => {
  const seen: PositionOptions[] = []
  vi.stubGlobal('navigator', {
    geolocation: {
      getCurrentPosition: (ok: (p: unknown) => void, _err: unknown, opts: PositionOptions) => {
        seen.push(opts)
        ok({ coords: { latitude: 48.8566, longitude: 2.3522 } })
      },
    },
  })
  return seen
}

describe('how old a position the browser may hand back', () => {
  it('"Use my location" always asks for a fresh fix', async () => {
    const seen = fake()
    await locateDevice()
    expect(seen[0].maximumAge).toBe(0)
  })
  it('the silent refresh on a new tab accepts at most five minutes', async () => {
    const seen = fake()
    await refreshDevice()
    expect(seen[0].maximumAge).toBeLessThanOrEqual(5 * 60_000)
  })
})
