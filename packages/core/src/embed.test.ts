import { describe, expect, it } from 'vitest'
import { refusesFraming, siteName } from './embed'

describe('embed', () => {
  it('knows sites that refuse framing, including subdomains', () => {
    expect(refusesFraming('https://x.com/home')).toBe(true)
    expect(refusesFraming('https://mail.google.com/')).toBe(true)
    expect(refusesFraming('https://www.github.com/')).toBe(true)
    expect(refusesFraming('https://en.wikipedia.org/')).toBe(false)
    expect(refusesFraming('https://notgoogle.com/')).toBe(false)
  })
  it('names sites', () => {
    expect(siteName('https://en.wikipedia.org/wiki/X')).toBe('Wikipedia')
    expect(siteName('https://x.com')).toBe('X')
  })
})
