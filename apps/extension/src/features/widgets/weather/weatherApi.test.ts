import { afterEach, describe, expect, it, vi } from 'vitest'
import { locateByNetwork, searchCities } from './weatherApi'

afterEach(() => vi.unstubAllGlobals())

const stub = (res: Response) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => res),
  )

describe('ST-11: city search checks the answer', () => {
  it('throws when the service answers with an error status, instead of reading it as "no results"', async () => {
    stub(new Response('nope', { status: 500 }))
    await expect(searchCities('Paris')).rejects.toThrow()
  })
  it('still returns results on success', async () => {
    stub(new Response(JSON.stringify({ results: [{ id: 1, name: 'Paris', latitude: 48.8, longitude: 2.3 }] })))
    await expect(searchCities('Paris')).resolves.toMatchObject([{ name: 'Paris', lat: 48.8 }])
  })
})

describe('locateByNetwork', () => {
  const answer = (body: unknown, ok = true) =>
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok, json: async () => body })),
    )
  afterEach(() => vi.unstubAllGlobals())

  it('returns a rounded position and a name, sending no coordinates', async () => {
    answer({ latitude: 22.5726, longitude: 88.3639, city: 'Kolkata' })
    expect(await locateByNetwork()).toEqual({ lat: 22.57, lon: 88.36, name: 'Kolkata' })
    expect(String((fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0])).not.toMatch(/latitude=/)
  })
  it('is null for a bad answer, a bad status, or a network failure', async () => {
    answer({ city: 'X' })
    expect(await locateByNetwork()).toBeNull()
    answer({}, false)
    expect(await locateByNetwork()).toBeNull()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new Error('offline'))),
    )
    expect(await locateByNetwork()).toBeNull()
  })
})
