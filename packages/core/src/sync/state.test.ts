import { describe, expect, it } from 'vitest'
import { parseSyncState } from './state'

describe('parseSyncState', () => {
  const dev = () => 'new-dev'
  it('is off for anything unusable, with a device id', () => {
    for (const raw of [null, undefined, 'x{', 5, [], { enabled: 'yes' }]) {
      const s = parseSyncState(raw, dev)
      expect(s.enabled).toBe(false)
      expect(s.device).toBe('new-dev')
    }
  })
  it('keeps valid fields and drops hostile ones', () => {
    const s = parseSyncState(
      JSON.stringify({
        enabled: true,
        device: 'd1',
        baseline: {
          look: { local: 'ab', remote: 'cd', at: 5 },
          bogus: { local: 'a', remote: 'b', at: 1 },
          css: { local: '<script>', remote: 'a', at: 1 },
        },
        gone: [{ id: 'a', at: 1 }, { id: 3 }],
        known: ['a', 4],
        notSynced: [{ id: 'css', bytes: 9, reason: 'quota' }, { id: 'x' }],
      }),
      dev,
    )
    expect(s.enabled).toBe(true)
    expect(s.device).toBe('d1')
    expect(Object.keys(s.baseline)).toEqual(['look'])
    expect(s.gone).toEqual([{ id: 'a', at: 1 }])
    expect(s.known).toEqual(['a'])
    expect(s.notSynced).toHaveLength(1)
  })
  it('keeps the remote-deleted notice while switched off', () => {
    expect(parseSyncState({ enabled: false, device: 'd', notice: 'remote-deleted' }, () => 'x').notice).toBe('remote-deleted')
  })
})
