import { afterEach, describe, expect, it, vi } from 'vitest'
import { searchCities } from './weatherApi'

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
