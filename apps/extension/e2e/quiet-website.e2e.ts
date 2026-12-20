import { expect } from '@playwright/test'
import { test } from './test'

test('Quiet offers focus sounds starting with rain, and can hide the time', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  const studio = page.getByRole('dialog', { name: 'Customise' })
  await studio.getByRole('radio', { name: 'Layout' }).click()
  await studio.getByRole('radio', { name: 'Quiet' }).first().click()
  await studio.getByRole('switch', { name: 'Time' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('time')).toHaveCount(0)

  const sounds = page.getByRole('group', { name: 'Focus sounds' })
  await sounds.getByRole('button', { name: 'Play Rain' }).click()
  await expect(sounds.getByRole('button', { name: 'Pause sound' })).toBeVisible()
  await sounds.getByRole('button', { name: 'Next sound: River' }).click()
  await expect(sounds).toContainText('River')
  await sounds.getByRole('button', { name: 'Pause sound' }).click()
  await expect(sounds.getByRole('button', { name: 'Play River' })).toBeVisible()
})

test('a website widget shrinks to just the site icon, and stays that way', async ({ page }) => {
  await page.route('https://example.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'hello' }))
  await page.goto('/')
  await page.getByRole('button', { name: 'Add a website' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add a website' })
  await dialog.getByLabel('Web address').fill('example.com')
  await dialog.getByRole('button', { name: 'Add website' }).click()

  const widget = page.locator('[data-widget^="embed"]')
  const corner = widget.getByRole('button', { name: /^Resize widget/ })
  const box = (await corner.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(0, 0, { steps: 8 })
  await page.mouse.up()

  const icon = widget.getByRole('link', { name: /^Open Example/ })
  await expect(icon).toBeVisible()
  await expect.poll(async () => (await widget.boundingBox())!.width).toBeLessThanOrEqual(80)
  await page.screenshot({ path: 'test-results/icon.png' })
  await page.reload()
  await expect(icon).toBeVisible()
  expect((await widget.boundingBox())!.height).toBeLessThanOrEqual(80)
})

test('a website widget turns into an icon and back with one click each', async ({ page }) => {
  await page.route('https://example.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'hello' }))
  await page.goto('/')
  await page.getByRole('button', { name: 'Add a website' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add a website' })
  await dialog.getByLabel('Web address').fill('example.com')
  await dialog.getByRole('button', { name: 'Add website' }).click()

  const widget = page.locator('[data-widget^="embed"]')
  await widget.getByRole('button', { name: 'Shrink to icon' }).click()
  await expect(widget.getByRole('link', { name: /^Open Example/ })).toBeVisible()
  await expect.poll(async () => (await widget.boundingBox())!.width).toBeLessThanOrEqual(80)

  await widget.hover()
  await widget.getByRole('button', { name: 'Show Example as a page' }).click()
  await expect(widget.locator('iframe')).toBeVisible()
})

test('the Quiet dock is only search and settings', async ({ page }) => {
  await page.goto('/')
  const dock = page.getByRole('navigation', { name: 'Dock' })
  await expect(page.getByRole('button', { name: 'Widgets', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Blog', exact: true })).toHaveAttribute('href', /\/blog$/)
  await page.getByRole('dialog').getByText('Layout', { exact: true }).click()
  await page.getByRole('dialog').getByText('Quiet', { exact: true }).first().click()
  await page.keyboard.press('Escape')
  await expect(dock.getByRole('button')).toHaveCount(2)
  await expect(dock.getByRole('button', { name: 'Settings', exact: true })).toBeVisible()
  await expect(dock.getByRole('button', { name: /Search/ })).toBeVisible()
})
