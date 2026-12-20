import { expect, type Page } from '@playwright/test'
import { test } from './test'

// A fresh browser context per test means a fresh workspace: Tasks, Focus and Breathe are in the dock.
const dock = (page: Page) => page.getByRole('navigation', { name: 'Dock' })
const icon = (page: Page, title: string) => dock(page).getByRole('button', { name: new RegExp(`^${title}( \\(on the page\\))?$`) })
const remove = (page: Page, title: string) => page.getByRole('button', { name: `Remove ${title}` })
const undo = (page: Page) => page.getByRole('button', { name: 'Undo' })
const titles = async (page: Page) =>
  (
    await dock(page)
      .getByRole('button')
      .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''))
  )
    .filter((l) => l && !l.startsWith('Remove ') && !l.startsWith('Profile'))
    .map((l) => l.replace(' (on the page)', ''))

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(icon(page, 'Tasks')).toBeVisible()
})

test.describe('removing a widget from the dock', () => {
  test('the ✕ appears on hover, removes the widget, and Undo puts it back in place', async ({ page }) => {
    expect(await titles(page)).toEqual(['Tasks', 'Focus', 'Breathe'])
    await icon(page, 'Focus').hover()
    await expect(remove(page, 'Focus')).toHaveCSS('opacity', '1') // after the short pause
    await remove(page, 'Focus').click()
    await expect(page.getByText('Removed Focus')).toBeVisible()
    expect(await titles(page)).toEqual(['Tasks', 'Breathe'])

    await undo(page).click()
    expect(await titles(page)).toEqual(['Tasks', 'Focus', 'Breathe'])
    await expect(undo(page)).toBeHidden()
  })

  test('removing two in a row keeps an Undo for each, newest first', async ({ page }) => {
    await remove(page, 'Tasks').click()
    await remove(page, 'Focus').click()
    expect(await titles(page)).toEqual(['Breathe'])
    await expect(page.getByText('Removed Focus')).toBeVisible()

    await undo(page).click()
    expect(await titles(page)).toEqual(['Focus', 'Breathe'])
    await expect(page.getByText('Removed Tasks')).toBeVisible()

    await undo(page).click()
    expect(await titles(page)).toEqual(['Tasks', 'Focus', 'Breathe'])
    await expect(undo(page)).toBeHidden()
  })

  test('Delete removes the focused widget; Backspace does not', async ({ page }) => {
    await icon(page, 'Tasks').focus()
    await page.keyboard.press('Backspace')
    expect(await titles(page)).toEqual(['Tasks', 'Focus', 'Breathe'])
    await page.keyboard.press('Delete')
    expect(await titles(page)).toEqual(['Focus', 'Breathe'])
  })

  test('the Undo stays for 8 seconds', async ({ page }) => {
    await page.clock.install()
    await page.goto('/')
    await expect(icon(page, 'Tasks')).toBeVisible()
    await remove(page, 'Tasks').click()
    await page.clock.runFor(6000)
    await expect(undo(page)).toBeVisible()
    await page.clock.runFor(2500)
    await expect(undo(page)).toBeHidden()
  })

  test('removal and Undo survive a reload as saved state', async ({ page }) => {
    await remove(page, 'Breathe').click()
    await expect
      .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('stilltab:workspace') ?? '{}').state?.enabled))
      .not.toContain('breathe')
    await page.reload()
    await expect(icon(page, 'Tasks')).toBeVisible()
    expect(await titles(page)).toEqual(['Tasks', 'Focus'])
  })

  test('switching profile drops a pending Undo, so it cannot add the widget to the other profile', async ({ page }) => {
    await page.getByRole('button', { name: 'Settings' }).click()
    const studio = page.getByRole('dialog', { name: 'Customise' })
    await studio.getByRole('radio', { name: 'Profiles' }).click()
    await studio.getByPlaceholder('Study').fill('Study')
    await studio.getByRole('button', { name: 'Start fresh' }).click()
    await studio.getByRole('button', { name: 'Close' }).click()
    await expect(page.getByRole('button', { name: 'Profile: Study' })).toBeVisible()

    await remove(page, 'Tasks').click()
    await expect(undo(page)).toBeVisible()
    await page.getByRole('button', { name: 'Profile: Study' }).click()
    await page.getByRole('option', { name: 'Main' }).click()
    await expect(page.getByRole('button', { name: 'Profile: Main' })).toBeVisible()
    await expect(undo(page)).toBeHidden()
    expect(await titles(page)).toEqual(['Tasks', 'Focus', 'Breathe'])
  })
})

test.describe('on a phone-width screen', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the dock fits: nothing is clipped and the page does not scroll sideways', async ({ page }) => {
    await page.reload()
    await expect(icon(page, 'Tasks')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    const buttons = page.locator('nav[aria-label=Dock] button:not([aria-label^="Remove"]), [role=group][aria-label=Widgets] button')
    for (const box of await buttons.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()))) {
      expect(box.left).toBeGreaterThanOrEqual(0)
      expect(box.right).toBeLessThanOrEqual(390)
    }
  })
})

test.describe('with a touch screen', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('the ✕ stays out of the way until the icon is tapped open', async ({ page }) => {
    await page.reload()
    await expect(icon(page, 'Tasks')).toBeVisible()
    await expect(remove(page, 'Tasks')).toHaveCSS('opacity', '0')
    await expect(remove(page, 'Tasks')).toHaveCSS('pointer-events', 'none')

    await icon(page, 'Tasks').tap()
    await expect(remove(page, 'Tasks')).toHaveCSS('opacity', '1')
    await expect(remove(page, 'Tasks')).toHaveCSS('pointer-events', 'auto')
    await remove(page, 'Tasks').tap()
    await expect(page.getByText('Removed Tasks')).toBeVisible()
  })
})

test('two websites share one dock icon with their number, and a list to pick from', async ({ page }) => {
  for (const address of ['example.com', 'example.org']) {
    await page.getByRole('button', { name: 'Add a website' }).click()
    const dialog = page.getByRole('dialog', { name: 'Add a website' })
    await dialog.getByLabel('Name').fill(address)
    await dialog.getByLabel('Web address').fill(address)
    await dialog.getByRole('radio', { name: 'Shortcut tile' }).click()
    await dialog.getByRole('button', { name: 'Add website' }).click()
  }
  const both = dock(page).getByRole('button', { name: '2 websites' })
  await expect(both).toHaveText('2')
  await both.click()
  const list = page.getByRole('list', { name: 'Websites' })
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await list.getByRole('button', { name: 'Remove example.org' }).click()
  // One website left: its own icon again.
  await expect(both).toBeHidden()
  await expect(icon(page, 'example.com')).toBeVisible()
})

test('scrolling on the timer changes the time and nothing else', async ({ page }) => {
  await icon(page, 'Focus').click()
  const time = page.getByRole('button', { name: /Select to change/ })
  const before = await time.textContent()
  const seen = await time.evaluate((el) => ({
    // False means the browser was told not to scroll.
    scrolled: el.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true })),
    swipeBlocked: !!el.closest('[data-no-swipe]'),
  }))
  expect(seen).toEqual({ scrolled: false, swipeBlocked: true })
  await expect(time).not.toHaveText(before!)
})
