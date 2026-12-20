import { expect, type Page } from '@playwright/test'
import { test } from './test'
import { mockWeatherServices } from './mockWeatherServices'

const openStyle = async (page: Page) => {
  await page.getByRole('button', { name: 'Settings' }).click()
  const studio = page.getByRole('dialog', { name: 'Customise' })
  await studio.getByRole('radio', { name: 'Style' }).click()
  return studio
}
const cssVar = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.querySelector('[data-widget-style]') as Element).getPropertyValue('--st-glass-opacity'))
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('stilltab:workspace') ?? '{}').state?.glassOpacity)

test.beforeEach(async ({ page }) => {
  await mockWeatherServices(page)
  await page.goto('/')
  await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
})

test.describe('glass opacity', () => {
  test('is offered only while Glass is the widget style, and defaults to 82%', async ({ page }) => {
    const studio = await openStyle(page)
    const slider = studio.getByRole('slider', { name: 'Glass opacity' })
    await expect(slider).toHaveValue('0.82')
    await expect(slider).toHaveAttribute('min', '0.3')
    await expect(slider).toHaveAttribute('max', '1')
    for (const style of ['Clear', 'Solid', 'Tinted']) {
      await studio.getByRole('radio', { name: style, exact: true }).click()
      await expect(slider).toBeHidden()
    }
    await studio.getByRole('radio', { name: 'Glass', exact: true }).click()
    await expect(slider).toBeVisible()
  })

  test('changes the panels live, shows the percentage, and is saved across a reload', async ({ page }) => {
    const studio = await openStyle(page)
    await studio.getByRole('slider', { name: 'Glass opacity' }).fill('0.5')
    await expect(studio.getByText('50%')).toBeVisible()
    expect(await cssVar(page)).toBe('50%')
    await expect.poll(() => stored(page)).toBe(0.5)

    await page.reload()
    await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
    expect(await cssVar(page)).toBe('50%')
    const again = await openStyle(page)
    await expect(again.getByRole('slider', { name: 'Glass opacity' })).toHaveValue('0.5')
  })

  test('a stored value that is missing or out of range falls back to the default', async ({ page }) => {
    // A fresh workspace is not written until something changes: make one change so there is a stored copy to damage.
    const studio = await openStyle(page)
    await studio.getByRole('slider', { name: 'Glass opacity' }).fill('0.7')
    await expect.poll(() => stored(page)).toBe(0.7)
    for (const bad of [undefined, 5, 0, 'x', null]) {
      await page.evaluate((v) => {
        const o = JSON.parse(localStorage.getItem('stilltab:workspace') ?? '{}')
        if (v === undefined) delete o.state.glassOpacity
        else o.state.glassOpacity = v
        localStorage.setItem('stilltab:workspace', JSON.stringify(o))
      }, bad)
      await page.reload()
      await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
      expect(await cssVar(page), `stored value ${String(bad)}`).toBe('82%')
    }
  })
})

test('turning the glass effect off removes every blur, and is remembered', async ({ page }) => {
  const blurred = () =>
    page.evaluate(() => [...document.querySelectorAll('#st-root *')].filter((el) => getComputedStyle(el).backdropFilter !== 'none').length)
  expect(await blurred()).toBeGreaterThan(0)
  const studio = await openStyle(page)
  await studio.getByRole('switch', { name: 'Glass effect' }).click()
  await expect.poll(blurred).toBe(0)
  await expect(studio.getByRole('slider', { name: 'Glass opacity' })).toBeHidden()

  await page.reload()
  await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
  expect(await blurred()).toBe(0)
})

test.describe('export and import', () => {
  test('a backup restores what was exported, and Undo returns to what was there', async ({ page }) => {
    const studio = await openStyle(page)
    const slider = studio.getByRole('slider', { name: 'Glass opacity' })
    await slider.fill('0.5')
    await expect.poll(() => stored(page)).toBe(0.5)

    const [download] = await Promise.all([page.waitForEvent('download'), studio.getByRole('button', { name: 'Export' }).click()])
    const file = JSON.parse(await (await import('node:fs/promises')).readFile((await download.path()) as string, 'utf8'))
    expect(file.format).toBe('stilltab.workspace')
    expect(file.data.glassOpacity).toBe(0.5)
    expect(Object.keys(file.data).filter((k) => k.startsWith('stilltab:'))).toEqual([]) // no secrets or caches in a backup

    await slider.fill('0.9')
    await expect.poll(() => stored(page)).toBe(0.9)
    await studio.locator('input[type=file]').setInputFiles(await download.path())
    const confirm = page.getByRole('dialog', { name: 'Restore this backup?' })
    await expect(confirm).toContainText('This replaces what you have now.')
    await confirm.getByRole('button', { name: 'Replace my workspace' }).click()
    await expect.poll(() => stored(page)).toBe(0.5)

    await page.getByRole('button', { name: 'Undo' }).click()
    await expect.poll(() => stored(page)).toBe(0.9)
  })

  test.describe('refuses files that are not a usable backup, and changes nothing', () => {
    const cases = [
      { name: 'not JSON', body: '{nope', message: 'This file is not valid JSON.' },
      { name: 'JSON but not a backup', body: JSON.stringify({ hello: 1 }), message: 'This is not a Stilltab backup file.' },
      {
        name: 'made by a newer version',
        body: JSON.stringify({ format: 'stilltab.workspace', schemaVersion: 999, data: {} }),
        message: 'This backup was made by a newer version of Stilltab. Update the extension, then try again.',
      },
      {
        name: 'over 5 MB',
        body: `{"a":"${'x'.repeat(5 * 1024 * 1024 + 10)}"}`,
        message: 'This file is too large to be a Stilltab backup.',
      },
    ]
    for (const c of cases) {
      test(c.name, async ({ page }) => {
        const studio = await openStyle(page)
        await studio.getByRole('slider', { name: 'Glass opacity' }).fill('0.6')
        await expect.poll(() => stored(page)).toBe(0.6)
        await studio
          .locator('input[type=file]')
          .setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(c.body) })
        const refusal = page.getByRole('dialog', { name: "Can't import this file" })
        await expect(refusal).toContainText(c.message)
        await expect(refusal.getByRole('button', { name: 'Replace my workspace' })).toHaveCount(0)
        await refusal.getByRole('button', { name: 'Cancel' }).click()
        expect(await stored(page)).toBe(0.6)
      })
    }
  })
})

test.describe('erase all data', () => {
  test('needs the word "erase", and Cancel changes nothing', async ({ page }) => {
    const studio = await openStyle(page)
    await studio.getByRole('slider', { name: 'Glass opacity' }).fill('0.6')
    await expect.poll(() => stored(page)).toBe(0.6)

    await studio.getByRole('button', { name: 'Erase all data on this device' }).click()
    const confirm = page.getByRole('dialog', { name: 'Erase all data on this device?' })
    const go = confirm.getByRole('button', { name: 'Erase everything' })
    const word = confirm.getByLabel('Type "erase" to confirm')
    await expect(go).toBeDisabled()
    for (const wrong of ['eras', 'delete']) {
      await word.fill(wrong)
      await expect(go).toBeDisabled()
    }
    await confirm.getByRole('button', { name: 'Cancel' }).click()
    expect(await stored(page)).toBe(0.6)

    await studio.getByRole('button', { name: 'Erase all data on this device' }).click()
    await word.fill(' ERASE ')
    await expect(go).toBeEnabled()
    await go.click()
    await expect(page.getByText('Make this tab yours')).toBeVisible() // back to a first run
    await expect.poll(() => stored(page)).toBe(0.82) // defaults are saved a moment after the reload
  })
})
