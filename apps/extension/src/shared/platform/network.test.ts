import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchText, FetchError } from './network'

afterEach(() => vi.unstubAllGlobals())

const stub = (res: Response) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => res),
  )

describe('ST-11: fetchText stops reading at the size cap', () => {
  it('rejects an endless stream as too large, and cancels it instead of downloading it all', async () => {
    let cancelled = false
    let pulled = 0
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled++
        controller.enqueue(new TextEncoder().encode('x'.repeat(1000)))
      },
      cancel() {
        cancelled = true
      },
    })
    stub(new Response(body))
    await expect(fetchText('https://example.test/c.ics', { maxChars: 5000 })).rejects.toMatchObject({ kind: 'too-large' })
    expect(cancelled).toBe(true)
    expect(pulled).toBeLessThan(20)
  })
  it('rejects at once when the server announces a size over the cap', async () => {
    stub(new Response('x', { headers: { 'content-length': '999999' } }))
    await expect(fetchText('https://example.test/c.ics', { maxChars: 5000 })).rejects.toBeInstanceOf(FetchError)
  })
  it('still returns a body within the cap', async () => {
    stub(new Response('BEGIN:VCALENDAR'))
    await expect(fetchText('https://example.test/c.ics', { maxChars: 5000 })).resolves.toBe('BEGIN:VCALENDAR')
  })
})
