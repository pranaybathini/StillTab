import type { Page } from '@playwright/test'

/**
 * Answers the weather services at once, so a test never waits on (or is rate-limited by) the real Open-Meteo. The new tab
 * contacts it on first load for its time-zone guess, and that call must not decide when the first save happens.
 */
export const mockWeatherServices = async (page: Page) => {
  await page.route('**/geocoding-api.open-meteo.com/**', (r) => r.fulfill({ json: { results: [] } }))
  await page.route('**/api.open-meteo.com/**', (r) =>
    r.fulfill({
      json: {
        current: { temperature_2m: 12.4, weather_code: 3, is_day: 1 },
        daily: {
          time: ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'],
          weather_code: [3, 3, 3, 3, 3],
          temperature_2m_max: [12, 11, 10, 11, 12],
          temperature_2m_min: [8, 7, 6, 7, 8],
        },
      },
    }),
  )
}
