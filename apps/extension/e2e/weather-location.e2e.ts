import { expect, type BrowserContext, type Page } from '@playwright/test'
import { test } from './test'

// "Use my location" regressions: a stale cached fix, and a slow reverse-geocode holding up the whole update.
const LONDON = { latitude: 51.5074, longitude: -0.1278 }
const PARIS = { latitude: 48.8566, longitude: 2.3522 }

const forecast = {
  current: { temperature_2m: 12.4, weather_code: 3, is_day: 1 },
  daily: {
    time: ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'],
    weather_code: [3, 3, 61, 3, 3],
    temperature_2m_max: [12, 11, 10, 11, 12],
    temperature_2m_min: [8, 7, 6, 7, 8],
  },
}

/** Mocks the three services. `hold` (when given) delays every reverse-geocode answer until it resolves. */
const mockServices = async (page: Page, hold?: Promise<void>) => {
  await page.route('**/geocoding-api.open-meteo.com/**', (r) => r.fulfill({ json: { results: [] } }))
  await page.route('**/api.open-meteo.com/**', (r) => r.fulfill({ json: forecast }))
  await page.route('**/api-bdc.io/**', async (r) => {
    const lat = Number(new URL(r.request().url()).searchParams.get('latitude'))
    await hold
    await r.fulfill({ json: { city: lat > 50 ? 'London' : 'Paris' } })
  })
}

const pill = (page: Page) => page.locator('button[aria-expanded]').first()
const openPanel = async (page: Page) => {
  if ((await pill(page).getAttribute('aria-expanded')) !== 'true') await pill(page).click()
}
const useMyLocation = async (page: Page) => {
  await openPanel(page)
  const change = page.locator('button[title="Change location"]')
  if (await change.count()) await change.click()
  await page.getByRole('button', { name: /Use my location/ }).click()
}

/** Mocks go in before the page loads, so the app never talks to the real services (not even for its time-zone guess). */
const start = async (context: BrowserContext, page: Page, hold?: Promise<void>) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation(LONDON)
  await mockServices(page, hold)
  await page.goto('/')
  await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
}

test('Use my location gets the current position, not a fix cached from earlier', async ({ context, page }) => {
  await start(context, page)
  await useMyLocation(page)
  await expect(pill(page)).toContainText('London')

  await context.setGeolocation(PARIS)
  await useMyLocation(page)
  await expect(pill(page)).toContainText('Paris')
})

test('the forecast does not wait for a slow place-name lookup', async ({ context, page }) => {
  let release!: () => void
  await start(context, page, new Promise<void>((resolve) => (release = resolve)))
  await useMyLocation(page)

  // The name lookup is still pending, yet the new place's temperature is already showing.
  await expect(pill(page)).toContainText('12°', { timeout: 2_000 })
  await expect(pill(page)).not.toContainText('London')

  release()
  await expect(pill(page)).toContainText('London')
})

test.describe('a failed or hung forecast request recovers on its own', () => {
  const sunny = { json: forecast }

  test('after the network fails and comes back, the forecast loads without a reload', async ({ context, page }) => {
    let online = false
    await context.route('**/geocoding-api.open-meteo.com/**', (r) =>
      r.fulfill({ json: { results: [{ id: 1, name: 'Kolkata', latitude: 22.5, longitude: 88.3, timezone: 'Asia/Calcutta' }] } }),
    )
    await context.route('**/api.open-meteo.com/**', (r) => (online ? r.fulfill(sunny) : r.abort('internetdisconnected')))
    await page.goto('/')
    await expect(pill(page)).toContainText('Kolkata')
    await expect(pill(page)).not.toContainText('12°')

    online = true
    await page.evaluate(() => window.dispatchEvent(new Event('online')))
    await expect(pill(page)).toContainText('12°')
  })

  test('while the forecast cannot load the panel says so, and "Try again" gets it', async ({ context, page }) => {
    let online = false
    await context.route('**/geocoding-api.open-meteo.com/**', (r) =>
      r.fulfill({ json: { results: [{ id: 1, name: 'Kolkata', latitude: 22.5, longitude: 88.3, timezone: 'Asia/Calcutta' }] } }),
    )
    await context.route('**/api.open-meteo.com/**', (r) => (online ? r.fulfill(sunny) : r.abort('internetdisconnected')))
    await page.goto('/')
    await expect(pill(page)).toContainText('Kolkata')
    await pill(page).click()
    const panel = page.getByRole('region', { name: 'Weather' })
    await expect(panel).toContainText(/couldn.t load the forecast for Kolkata/i)
    await expect(panel).not.toContainText('Getting the forecast')

    online = true
    await panel.getByRole('button', { name: 'Try again' }).click()
    await expect(pill(page)).toContainText('12°')
    await expect(panel).not.toContainText(/couldn.t load/i)
  })

  test('choosing another city after a failure shows loading, not the old failure', async ({ context, page }) => {
    let online = false
    await context.route('**/geocoding-api.open-meteo.com/**', (r) =>
      r.fulfill({
        json: {
          results: [
            {
              id: 1,
              name: new URL(r.request().url()).searchParams.get('name') ?? 'X',
              latitude: 22.5,
              longitude: 88.3,
              timezone: 'Asia/Calcutta',
            },
          ],
        },
      }),
    )
    await context.route('**/api.open-meteo.com/**', async (r) => {
      if (!online) return r.abort('internetdisconnected')
      await new Promise((done) => setTimeout(done, 1_500)) // slow enough to look at the panel while it loads
      await r.fulfill(sunny)
    })
    await page.goto('/')
    await pill(page).click()
    const panel = page.getByRole('region', { name: 'Weather' })
    await expect(panel).toContainText(/couldn.t load the forecast/i)

    online = true
    await panel.getByRole('button', { name: 'Change city' }).click()
    await page.getByLabel('Search for a city').fill('Paris')
    await page.getByRole('option').first().locator('button').click()
    await expect(panel).toContainText('Getting the forecast for Paris')
    await expect(panel).not.toContainText(/couldn.t load/i)
    await expect(pill(page)).toContainText('12°')
  })

  test('a request that never answers times out, so the next attempt can run', async ({ context, page }) => {
    let calls = 0
    await context.route('**/geocoding-api.open-meteo.com/**', (r) =>
      r.fulfill({ json: { results: [{ id: 1, name: 'Kolkata', latitude: 22.5, longitude: 88.3, timezone: 'Asia/Calcutta' }] } }),
    )
    await context.route('**/api.open-meteo.com/**', (r) => (++calls === 1 ? new Promise(() => undefined) : r.fulfill(sunny)))
    await page.clock.install()
    await page.goto('/')
    await expect(pill(page)).toContainText('Kolkata')
    await page.clock.runFor(15_000) // well past the request timeout
    await page.evaluate(() => window.dispatchEvent(new Event('online')))
    await expect(pill(page)).toContainText('12°')
  })
})

test.describe('when the device cannot find its position', () => {
  const failLocation = (page: Page) =>
    page.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = (_ok, err) =>
        err?.({ code: 2, message: 'unavailable', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError)
    })

  test('Use my location falls back to an approximate place from the network', async ({ page }) => {
    await failLocation(page)
    await mockServices(page)
    // The no-coordinates request is the network lookup; registered last so it wins over the reverse-geocode mock.
    await page.route('**/api-bdc.io/**', (r) =>
      new URL(r.request().url()).searchParams.has('latitude')
        ? r.fulfill({ json: { city: 'Paris' } })
        : r.fulfill({ json: { latitude: 22.57, longitude: 88.36, city: 'Kolkata' } }),
    )
    await page.goto('/')
    await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
    await useMyLocation(page)
    await expect(pill(page)).toContainText('Kolkata')
  })

  test('with the network lookup failing too, it explains and offers a city search', async ({ page }) => {
    await failLocation(page)
    await mockServices(page)
    await page.route('**/api-bdc.io/**', (r) => r.abort('internetdisconnected'))
    await page.goto('/')
    await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
    await useMyLocation(page)
    await expect(page.getByText(/Location Services/)).toBeVisible()
  })
})

test('the panel has a visible way to set the city by hand', async ({ page }) => {
  await mockServices(page)
  await page.route('**/geocoding-api.open-meteo.com/**', (r) =>
    r.fulfill({ json: { results: [{ id: 7, name: 'Pune', admin1: 'Maharashtra', country: 'India', latitude: 18.52, longitude: 73.86 }] } }),
  )
  await page.goto('/')
  await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
  await openPanel(page)
  await page.getByRole('button', { name: /Set my city manually|Change location/ }).click()
  await page.getByLabel('Search for a city').fill('Pune')
  await page.getByRole('option', { name: /Pune/ }).click()
  await expect(pill(page)).toContainText('Pune')
})
