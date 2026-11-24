import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { settle } from './settle'

describe('settle', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('reports ok when the task finishes in time', async () => {
    expect(await settle(Promise.resolve(1), 1000)).toEqual({ status: 'ok' })
  })

  it('reports the error instead of throwing', async () => {
    const error = new Error('storage unavailable')
    expect(await settle(Promise.reject(error), 1000)).toEqual({ status: 'failed', error })
  })

  it('reports a timeout when the task never finishes', async () => {
    const r = settle(new Promise(() => {}), 1000)
    await vi.advanceTimersByTimeAsync(1000)
    expect(await r).toEqual({ status: 'timeout' })
  })

  it('does not report a timeout after finishing', async () => {
    const r = settle(Promise.resolve(), 1000)
    await vi.advanceTimersByTimeAsync(5000)
    expect(await r).toEqual({ status: 'ok' })
  })
})
