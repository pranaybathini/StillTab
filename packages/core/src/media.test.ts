import { describe, expect, it } from 'vitest'
import { checkVideoFile, MAX_VIDEO_BYTES } from './media'

describe('checkVideoFile', () => {
  it('accepts mp4 and webm within the limit', () => {
    expect(checkVideoFile({ type: 'video/mp4', size: 1000 })).toBeNull()
    expect(checkVideoFile({ type: 'video/webm', size: MAX_VIDEO_BYTES })).toBeNull()
  })
  it('rejects other types, empty and oversized files', () => {
    expect(checkVideoFile({ type: 'video/quicktime', size: 1000 })).toBe('type')
    expect(checkVideoFile({ type: 'image/png', size: 1000 })).toBe('type')
    expect(checkVideoFile({ type: 'video/mp4', size: 0 })).toBe('empty')
    expect(checkVideoFile({ type: 'video/mp4', size: MAX_VIDEO_BYTES + 1 })).toBe('size')
  })
})
