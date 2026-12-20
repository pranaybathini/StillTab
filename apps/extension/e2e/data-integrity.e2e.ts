import { expect, type Page } from '@playwright/test'
import { test } from './test'

// Data-integrity regressions (audit ST-03, ST-05; ST-04 needs the real extension, see extension-concurrency.e2e.ts). The web build keeps data in localStorage, which has the same
// "write can fail" and "last writer wins" behaviour as chrome.storage.local.
const WORKSPACE = 'stilltab:workspace'
const SNAPSHOTS = 'stilltab:snapshots'

// No real network: a background weather refresh would otherwise save at unpredictable moments.
test.beforeEach(async ({ page }) => {
  await page.route(/open-meteo\.com|api-bdc\.io/, (r) => r.abort())
})

const addTask = async (page: Page, title: string) => {
  await page
    .getByRole('navigation', { name: 'Dock' })
    .getByRole('button', { name: /^Tasks( \(on the page\))?$/ })
    .click()
  const box = page.getByLabel('Add a task')
  await box.fill(title)
  await box.press('Enter')
  await expect(page.getByText(title, { exact: true })).toBeVisible()
}

/** Fills localStorage until not even one more character fits. Returns nothing; leaves the page with no room to write. */
const fillStorage = (page: Page) =>
  page.evaluate(() => {
    let size = 1 << 20
    while (size >= 1) {
      try {
        localStorage.setItem(`zz-filler-${size}-${localStorage.length}`, 'x'.repeat(size))
      } catch {
        size = size >> 1
      }
    }
  })

const storedTitles = (page: Page) =>
  page.evaluate((key) => {
    const raw = localStorage.getItem(key)
    return raw ? [...raw.matchAll(/"title":"([^"]+)"/g)].map((m) => m[1]) : []
  }, WORKSPACE)

test.describe('ST-03: a save that fails is reported, not ignored', () => {
  test('with storage full, a change shows a warning and is kept for retry', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
    await page.evaluate((k) => localStorage.removeItem(k), SNAPSHOTS)
    await fillStorage(page)

    await addTask(page, 'Buy milk')
    const warning = page.getByRole('alert')
    await expect(warning).toContainText(/couldn.t save/i)
    expect(await storedTitles(page)).not.toContain('Buy milk')

    // Free some room: Try again saves what is on screen and the warning goes away.
    await page.evaluate(() => {
      for (const k of Object.keys(localStorage).filter((k) => k.startsWith('zz-filler-'))) localStorage.removeItem(k)
    })
    await warning
      .getByRole('button', { name: 'Try again' })
      .click({ timeout: 2_000 })
      .catch(() => undefined)
    await expect(warning).toBeHidden()
    expect(await storedTitles(page)).toContain('Buy milk')
  })

  /** Three earlier versions, newest first, each ~20 KB so that dropping one frees real room. */
  const seedSnapshots = (page: Page, count: number) =>
    page.evaluate(
      ([key, n]) => {
        const pad = 'x'.repeat(20_000)
        const list = Array.from({ length: n }, (_, i) => ({
          at: 1_000_000 - i * 1000,
          reason: 'auto',
          value: JSON.stringify({ state: { tasks: [], pad }, version: 3 }),
        }))
        localStorage.setItem(key, JSON.stringify(list))
      },
      [SNAPSHOTS, count] as const,
    )
  const snapshotTimes = (page: Page) =>
    page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? '[]') as { at: number }[]).map((s) => s.at), SNAPSHOTS)

  test('when full, the oldest snapshots go first: the change is saved, no warning, the newest snapshot stays', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
    await seedSnapshots(page, 3)
    await fillStorage(page)

    await addTask(page, 'Second')
    await expect.poll(() => storedTitles(page)).toContain('Second')
    await expect(page.getByRole('alert')).toBeHidden()
    const kept = await snapshotTimes(page)
    expect(kept).toContain(1_000_000) // the newest
    expect(kept).not.toContain(1_000_000 - 2000) // the oldest was dropped
  })

  test('the last snapshot is never sacrificed: if the save still cannot fit, the warning stays and the snapshot is kept', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
    await seedSnapshots(page, 1)
    // Leave no room beyond what the snapshot itself holds is not needed: fill to the brim, so only dropping it would free space.
    await fillStorage(page)

    await addTask(page, 'Too big')
    await expect(page.getByRole('alert')).toContainText(/couldn.t save/i)
    expect(await snapshotTimes(page)).toEqual([1_000_000])
    expect(await storedTitles(page)).not.toContain('Too big')
  })
})

test.describe('ST-05: unreadable saved data offers a way back', () => {
  const CORRUPT = '{"state":{"tasks":[{"id":"a"'
  const failed = (page: Page) => page.getByRole('heading', { name: /couldn.t load your saved data/i })

  /** A normal session with one task, then the stored workspace is damaged and one earlier version exists. */
  const corruptWithSnapshot = async (page: Page) => {
    await page.goto('/')
    await addTask(page, 'Keep me')
    await expect.poll(() => storedTitles(page)).toContain('Keep me')
    await page.evaluate(
      ([ws, snaps, bad]) => {
        const good = localStorage.getItem(ws)!
        localStorage.setItem(snaps, JSON.stringify([{ at: Date.now() - 60_000, value: good, reason: 'auto' }]))
        localStorage.setItem(ws, bad)
      },
      [WORKSPACE, SNAPSHOTS, CORRUPT],
    )
    await page.reload()
  }

  test('says so straight away instead of a blank page for 8 seconds', async ({ page }) => {
    await corruptWithSnapshot(page)
    await expect(failed(page)).toBeVisible({ timeout: 2_000 })
  })

  test('an earlier version can be restored', async ({ page }) => {
    await corruptWithSnapshot(page)
    await expect(failed(page)).toBeVisible({ timeout: 2_000 })
    await page
      .getByRole('button', { name: /^Restore/ })
      .first()
      .click()
    await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
    expect(await storedTitles(page)).toContain('Keep me')
  })

  test('restoring a version that kept other profiles brings those profiles back too', async ({ page }) => {
    await corruptWithSnapshot(page)
    const work = JSON.stringify({ state: { tasks: [{ id: 'w1', title: 'Work only', done: false }] }, version: 3 })
    await page.evaluate(
      ([snaps, w]) => {
        const list = JSON.parse(localStorage.getItem(snaps)!)
        const index = JSON.stringify({
          activeId: 'main',
          profiles: [
            { id: 'main', name: 'Main' },
            { id: 'work', name: 'Work' },
          ],
        })
        list[0].profiles = { index, blobs: { work: w } }
        localStorage.setItem(snaps, JSON.stringify(list))
      },
      [SNAPSHOTS, work],
    )
    await page.reload()
    await expect(failed(page)).toBeVisible({ timeout: 2_000 })
    await page
      .getByRole('button', { name: /^Restore/ })
      .first()
      .click()
    await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('stilltab:profile:work'))).toBe(work)
    expect(await page.evaluate(() => localStorage.getItem('stilltab:profiles'))).toContain('Work')
  })

  test('the raw data can be downloaded before anything is erased', async ({ page }) => {
    await corruptWithSnapshot(page)
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: /download my data/i }).click()
    const file = await download
    expect(await (await import('node:fs/promises')).readFile((await file.path())!, 'utf8')).toBe(CORRUPT)
  })

  test('reset asks first, and Cancel changes nothing', async ({ page }) => {
    await corruptWithSnapshot(page)
    await page.getByRole('button', { name: 'Reset saved data' }).click()
    await expect(page.getByText(/permanently erases/i)).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    expect(await page.evaluate((k) => localStorage.getItem(k), SNAPSHOTS)).not.toBeNull()
    expect(await page.evaluate((k) => localStorage.getItem(k), WORKSPACE)).toBe(CORRUPT)

    await page.getByRole('button', { name: 'Reset saved data' }).click()
    await page.getByRole('button', { name: 'Erase everything' }).click()
    await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
    expect(await storedTitles(page)).not.toContain('Keep me')
  })
})

test.describe('ST-14: data from a newer version keeps its version stamp', () => {
  test('an older build saving a change does not re-stamp the data', async ({ page }) => {
    await page.goto('/')
    await addTask(page, 'Before')
    await expect.poll(() => storedTitles(page)).toContain('Before')
    // Pretend a newer build wrote this: same data, version 99.
    await page.evaluate((key) => {
      const j = JSON.parse(localStorage.getItem(key)!)
      localStorage.setItem(key, JSON.stringify({ ...j, version: 99 }))
    }, WORKSPACE)
    await page.reload()
    await addTask(page, 'After')
    await expect.poll(() => storedTitles(page)).toContain('After')
    expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).version, WORKSPACE)).toBe(99)
    expect(await storedTitles(page)).toContain('Before')
  })
})
