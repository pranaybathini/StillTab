import { describe, expect, it } from 'vitest'
import { timezoneCity } from './timezone'

describe('timezoneCity', () => {
  it.each([
    ['Europe/London', 'London'],
    ['America/New_York', 'New York'],
    ['America/Argentina/Buenos_Aires', 'Buenos Aires'],
    ['America/Indiana/Knox', 'Knox'],
    ['Asia/Kolkata', 'Kolkata'],
    ['Asia/Tokyo', 'Tokyo'],
    ['Australia/Sydney', 'Sydney'],
  ])('%s -> %s', (zone, city) => expect(timezoneCity(zone)).toBe(city))

  it('maps older names that no longer match the city', () => {
    expect(timezoneCity('Asia/Calcutta')).toBe('Kolkata')
    expect(timezoneCity('Asia/Saigon')).toBe('Ho Chi Minh City')
    expect(timezoneCity('Europe/Kiev')).toBe('Kyiv')
  })

  it('returns nothing for zones that name no city', () => {
    for (const z of ['UTC', 'GMT', 'Etc/GMT+5', 'Etc/UTC', 'EST', '', undefined]) expect(timezoneCity(z)).toBeUndefined()
  })
})

import { pickByTimezone } from './timezone'

describe('pickByTimezone', () => {
  const results = [
    { name: 'Portland', timezone: 'America/New_York' },
    { name: 'Portland', timezone: 'America/Los_Angeles' },
  ]
  it('prefers the result in the browser zone', () => expect(pickByTimezone(results, 'America/Los_Angeles')).toBe(results[1]))
  it('falls back to the first result', () => {
    expect(pickByTimezone(results, 'Asia/Tokyo')).toBe(results[0])
    expect(pickByTimezone(results, undefined)).toBe(results[0])
  })
  it('is undefined for no results', () => expect(pickByTimezone([], 'Asia/Tokyo')).toBeUndefined())
})
