import { describe, expect, it, vi } from 'vitest'
import { ensureNotifications, type PermissionsApi } from './notifications'

const api = (has: boolean, grants: boolean): PermissionsApi & { request: ReturnType<typeof vi.fn> } => ({
  contains: vi.fn(async () => has),
  request: vi.fn(async () => grants),
})

describe('ensureNotifications', () => {
  it('is unsupported without a permissions API and leaves the asked flag alone', async () => {
    expect(await ensureNotifications(undefined, false)).toEqual({ outcome: 'unsupported', asked: false })
  })

  it('does not prompt when already granted', async () => {
    const a = api(true, false)
    expect(await ensureNotifications(a, false)).toEqual({ outcome: 'granted', asked: false })
    expect(a.request).not.toHaveBeenCalled()
  })

  it('prompts the first time and records that it asked', async () => {
    const a = api(false, true)
    expect(await ensureNotifications(a, false)).toEqual({ outcome: 'granted', asked: true })
    expect(a.request).toHaveBeenCalledWith({ permissions: ['notifications'] })
  })

  it('records a refusal', async () => {
    expect(await ensureNotifications(api(false, false), false)).toEqual({ outcome: 'declined', asked: true })
  })

  it('never nags after a refusal', async () => {
    const a = api(false, true)
    expect(await ensureNotifications(a, true)).toEqual({ outcome: 'skipped', asked: true })
    expect(a.request).not.toHaveBeenCalled()
  })

  it('still honours a permission the user later granted in browser settings', async () => {
    expect((await ensureNotifications(api(true, false), true)).outcome).toBe('granted')
  })

  it('does not mark as asked when the request throws (no user gesture)', async () => {
    const a = api(false, true)
    a.request.mockRejectedValue(new Error('This function must be called during a user gesture'))
    expect(await ensureNotifications(a, false)).toEqual({ outcome: 'unavailable', asked: false })
  })
})
