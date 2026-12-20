import { mkdtemp, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, expect, type BrowserContext, type Page } from '@playwright/test'
import { dismissWelcome, test } from './test'

// ST-04 / ST-16: runs the BUILT extension (`npm run build` first) in Playwright's bundled Chromium, so the data really
// lives in chrome.storage.local. The web build's localStorage is not a fair stand-in: another tab can read a stale value from it.
const EXTENSION = fileURLToPath(new URL('../.output/chrome-mv3', import.meta.url))
const WORKSPACE = 'stilltab:workspace'

// Only used inside page.evaluate, where the extension page provides it.
declare const chrome: {
  storage: { local: { get(key: string): Promise<Record<string, unknown>>; set(items: Record<string, unknown>): Promise<void> } }
  alarms: { create: unknown }
}

// One browser, one profile, one test at a time: the tests below share it.
test.describe.configure({ mode: 'serial' })

let dir: string
let context: BrowserContext
let newTabUrl: string

test.beforeAll(async () => {
  if (!existsSync(join(EXTENSION, 'manifest.json'))) throw new Error('Build the extension first: npm run build -w @stilltab/extension')
  dir = await mkdtemp(join(tmpdir(), 'stilltab-e2e-'))
  context = await chromium.launchPersistentContext(dir, {
    channel: 'chromium',
    headless: true,
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
  })
  context.on('page', (page) => void dismissWelcome(page))
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'))
  newTabUrl = `chrome-extension://${new URL(worker.url()).host}/newtab.html`
})
test.afterAll(async () => {
  await context?.close()
  await rm(dir, { recursive: true, force: true })
})

const storedTitles = (page: Page) =>
  page.evaluate(async (key) => {
    const raw = (await chrome.storage.local.get(key))[key] as string | undefined
    return raw ? [...raw.matchAll(/"title":"([^"]+)"/g)].map((m) => m[1]) : []
  }, WORKSPACE)

const add = async (page: Page, title: string) => {
  const box = page.getByLabel('Add a task')
  await box.fill(title)
  await box.press('Enter')
  await expect(page.getByText(title, { exact: true })).toBeVisible() // shown at once in the tab it was typed in
}

test('ten simultaneous pairs of new tasks from two tabs are all kept, in storage and in both tabs', async () => {
  const a = await context.newPage()
  await a.goto(newTabUrl)
  await a
    .getByRole('navigation', { name: 'Dock' })
    .getByRole('button', { name: /^Tasks( \(on the page\))?$/ })
    .click()
  const b = await context.newPage()
  await b.goto(newTabUrl)
  await expect(b.getByLabel('Add a task')).toBeVisible() // the open Tasks panel reached the second tab

  const wanted: string[] = []
  for (let i = 0; i < 10; i++) {
    wanted.push(`A${i}`, `B${i}`)
    await Promise.all([add(a, `A${i}`), add(b, `B${i}`)])
    await a.waitForTimeout(150)
  }
  const mine = (titles: string[]) => titles.filter((t) => /^[AB]\d$/.test(t)).sort()
  await expect.poll(async () => mine(await storedTitles(a)), { timeout: 5_000 }).toEqual(wanted.sort())
  // Each tab ends up showing all twenty, not just its own.
  for (const page of [a, b]) for (const t of wanted) await expect(page.getByText(t, { exact: true })).toBeVisible()
  await a.close()
  await b.close()
})

// Weather place across tabs: a city chosen in one tab must reach the others and stay, including tabs opened afterwards.
test('a city chosen in one tab is shown by the other tabs and is not reverted by their own weather refresh', async () => {
  await context.route('**/geocoding-api.open-meteo.com/**', (r) => {
    const name = new URL(r.request().url()).searchParams.get('name') ?? 'X'
    return r.fulfill({
      json: { results: [{ id: 1, name, admin1: 'Test', country: 'Land', latitude: 10 + name.length, longitude: 20, timezone: 'Etc/UTC' }] },
    })
  })
  await context.route('**/api.open-meteo.com/**', (r) =>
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
  const pill = (p: Page) => p.locator('button[aria-expanded]').first()
  const choose = async (p: Page, city: string) => {
    if ((await pill(p).getAttribute('aria-expanded')) !== 'true') await pill(p).click()
    const change = p.locator('button[title="Change location"], button[title^="Guessed"]')
    if (await change.count()) await change.first().click()
    await p.getByLabel('Search for a city').fill(city)
    await p.getByRole('option').first().locator('button').click()
  }
  const a = await context.newPage()
  await a.goto(newTabUrl)
  const b = await context.newPage()
  await b.goto(newTabUrl)
  await a.waitForTimeout(1500) // both tabs have settled (and each has refreshed its own forecast)

  await choose(a, 'Tokyo')
  await expect(pill(a)).toContainText('Tokyo')
  await expect(pill(b)).toContainText('Tokyo')
  await a.waitForTimeout(2000) // neither tab's background refresh may put the old city back
  await expect(pill(a)).toContainText('Tokyo')
  await expect(pill(b)).toContainText('Tokyo')

  const c = await context.newPage()
  await c.goto(newTabUrl)
  await expect(pill(c)).toContainText('Tokyo')

  await choose(b, 'Sydney')
  for (const p of [a, b, c]) await expect(pill(p)).toContainText('Sydney')
  await a.waitForTimeout(2000)
  for (const p of [a, b, c]) await expect(pill(p)).toContainText('Sydney')
  await context.unroute('**/geocoding-api.open-meteo.com/**')
  await context.unroute('**/api.open-meteo.com/**')
  for (const p of [a, b, c]) await p.close()
})

// ST-16: the service worker completes a due focus timer while a tab saves. Neither write may be lost, whichever gets in first.
for (const order of ['timer first', 'save first'] as const) {
  test(`a focus timer completed by the service worker and a tab's save both survive (${order})`, async () => {
    const title = `kept-${order.replace(' ', '-')}`
    const a = await context.newPage()
    await a.goto(newTabUrl)
    await a
      .getByRole('navigation', { name: 'Dock' })
      .getByRole('button', { name: /^Tasks( \(on the page\))?$/ })
      .click()
    const b = await context.newPage()
    await b.goto(newTabUrl)
    await expect(b.getByLabel('Add a task')).toBeVisible()
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'))

    const sessions = (page: Page) =>
      page.evaluate(async (key) => {
        const raw = (await chrome.storage.local.get(key))[key] as string
        const focus = JSON.parse(raw).state.focus as { status: string; history: Record<string, number> }
        return { status: focus.status, done: Object.values(focus.history).reduce((n, v) => n + v, 0) }
      }, WORKSPACE)
    const before = (await sessions(a)).done

    // Hold the workspace lock, so everything that wants to save has to queue behind it.
    await a.evaluate(async () => {
      await new Promise<void>((held) => {
        void navigator.locks.request(
          'stilltab:workspace',
          () => new Promise<void>((release) => (((window as unknown as { __release: () => void }).__release = release), held())),
        )
      })
    })
    // A focus session that is already due.
    await a.evaluate(async (key) => {
      const j = JSON.parse(((await chrome.storage.local.get(key))[key] as string) ?? '{}')
      j.state.focus = { ...j.state.focus, mode: 'focus', status: 'running', endsAt: Date.now() - 1000, plannedMs: 25 * 60_000 }
      await chrome.storage.local.set({ [key]: JSON.stringify(j) })
    }, WORKSPACE)

    const fireTimer = () =>
      worker.evaluate(() =>
        (chrome.alarms.create as (n: string, i: { when: number }) => unknown)('stilltab:focus-end', { when: Date.now() }),
      )
    const save = async () => {
      await b.getByLabel('Add a task').fill(title)
      await b.getByLabel('Add a task').press('Enter')
      await expect(b.getByText(title, { exact: true })).toBeVisible()
    }
    if (order === 'timer first') {
      await fireTimer()
      await b.waitForTimeout(300)
      await save()
    } else {
      await save()
      await fireTimer()
      await b.waitForTimeout(300)
    }
    await a.evaluate(() => (window as unknown as { __release: () => void }).__release())

    await expect.poll(async () => (await storedTitles(a)).includes(title), { timeout: 8_000 }).toBe(true)
    await expect.poll(async () => await sessions(a), { timeout: 8_000 }).toEqual({ status: 'idle', done: before + 1 })
    await a.close()
    await b.close()
  })
}

// ST-06: the packaged extension opens, renders and stays quiet, with only the permissions the store listing discloses.
test('smoke: the new tab renders with no errors and the manifest asks for the disclosed permissions', async () => {
  const page = await context.newPage()
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    // Network lookups are blocked below on purpose, so their failures are expected noise.
    if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) problems.push(`console: ${m.text()}`)
  })
  await page.route(/open-meteo\.com|api-bdc\.io|unsplash\.com/, (r) => r.abort())
  await page.goto(newTabUrl)
  await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Settings' })).toBeVisible()
  const manifest = await page.evaluate(() =>
    (
      globalThis as unknown as { chrome: { runtime: { getManifest(): { permissions?: string[]; optional_permissions?: string[] } } } }
    ).chrome.runtime.getManifest(),
  )
  expect([...(manifest.permissions ?? [])].sort()).toEqual(expect.arrayContaining(['alarms', 'geolocation', 'storage']))
  expect(manifest.permissions).not.toContain('tabs')
  expect(manifest.permissions).not.toContain('history')
  expect(problems).toEqual([])
  await page.close()
})
