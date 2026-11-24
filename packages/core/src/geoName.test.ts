import { describe, expect, it } from 'vitest'
import { fallbackPlaceName, isFallbackName, placeNameFromReverse, roundCoord } from './geoName'

describe('placeNameFromReverse', () => {
  it('joins area and city', () =>
    expect(placeNameFromReverse({ locality: 'Serilingampally', city: 'Hyderabad', principalSubdivision: 'Telangana' })).toBe(
      'Serilingampally, Hyderabad',
    ))
  it('does not repeat when area equals city', () => expect(placeNameFromReverse({ locality: 'Paris', city: 'paris' })).toBe('paris'))
  it('adds the region for a lone town', () =>
    expect(placeNameFromReverse({ city: 'Leeds', principalSubdivision: 'England' })).toBe('Leeds, England'))
  it('falls back to region or country', () => {
    expect(placeNameFromReverse({ city: '', locality: '', principalSubdivision: 'Telangana' })).toBe('Telangana')
    expect(placeNameFromReverse({ countryName: 'India' })).toBe('India')
  })
  it('returns null for junk', () => {
    expect(placeNameFromReverse(null)).toBeNull()
    expect(placeNameFromReverse({ locality: 5 })).toBeNull()
    expect(placeNameFromReverse({})).toBeNull()
  })
})

describe('fallbacks', () => {
  it('recognises placeholder names', () => {
    expect(isFallbackName(fallbackPlaceName())).toBe(true)
    expect(isFallbackName('My location')).toBe(true)
    expect(isFallbackName('Hyderabad')).toBe(false)
  })
  it('rounds to two decimals', () => expect(roundCoord(17.44369)).toBe(17.44))
})
