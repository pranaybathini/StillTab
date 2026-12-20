import { test as base, type Page } from '@playwright/test'

/** A fresh workspace opens with the welcome dialog. Close it whenever it gets in a test's way. */
export async function dismissWelcome(page: Page) {
  const welcome = page.getByRole('dialog', { name: 'Make your new tab yours' })
  await page.addLocatorHandler(welcome, () => welcome.getByRole('button', { name: 'Start minimal' }).click())
}

export const test = base.extend({
  page: async ({ page }, run) => {
    await dismissWelcome(page)
    await run(page)
  },
})
