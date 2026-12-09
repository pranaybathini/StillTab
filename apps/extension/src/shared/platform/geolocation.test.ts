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

/** A location service that answers each request in turn: a position, or an error code (1 denied, 2 unavailable, 3 timeout). */
const scripted = (answers: Array<'ok' | 1 | 2 | 3>) => {
  const seen: PositionOptions[] = []
  vi.stubGlobal('navigator', {
    geolocation: {
      getCurrentPosition: (ok: (p: unknown) => void, err: (e: unknown) => void, opts: PositionOptions) => {
        seen.push(opts)
        const a = answers.shift() ?? 2
        if (a === 'ok') ok({ coords: { latitude: 12.9716, longitude: 77.5946 } })
        else err({ code: a, PERMISSION_DENIED: 1 })
      },
    },
  })
  return seen
}

describe('"Use my location" when the browser cannot produce a fresh fix', () => {
  it('falls back to the position the browser last knew instead of failing', async () => {
    const seen = scripted([3, 'ok'])
    await expect(locateDevice()).resolves.toEqual({ lat: 12.97, lon: 77.59 })
    expect(seen[0].maximumAge).toBe(0)
    expect(seen[1].maximumAge).toBeGreaterThan(0)
  })
  it('does not retry when the person said no', async () => {
    const seen = scripted([1, 'ok'])
    await expect(locateDevice()).rejects.toBe('denied')
    expect(seen).toHaveLength(1)
  })
  it('reports a timeout as a timeout, and no service as unavailable, when nothing is known either', async () => {
    scripted([3, 3])
    await expect(locateDevice()).rejects.toBe('timeout')
    scripted([2, 2])
    await expect(locateDevice()).rejects.toBe('unavailable')
  })
})
