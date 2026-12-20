import { expect, test } from '@playwright/test'

test('the welcome dialog is shown once, even when nothing else is changed', async ({ page }) => {
  await page.goto('/')
  const welcome = page.getByRole('dialog', { name: 'Make your new tab yours' })
  await welcome.getByRole('button', { name: 'Start minimal' }).click()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('stilltab:workspace'))).not.toBeNull()
  await page.reload()
  await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
  await expect(welcome).toBeHidden()
})
