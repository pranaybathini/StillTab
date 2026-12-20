import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'
import { test } from './test'

// ST-10: the Customise drawer had a colour-contrast failure (helper text, 3.6:1 against the 4.5:1 minimum).
for (const scheme of ['light', 'dark'] as const)
  test(`the Customise drawer has no colour-contrast failures (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await page.route(/open-meteo\.com|api-bdc\.io/, (r) => r.abort())
    await page.goto('/')
    await page.getByRole('button', { name: 'Settings' }).click()
    await expect(page.getByText('A new landscape photo each day.')).toBeVisible()
    // axe skips text that is mid-fade, which would hide a real failure: let every animation finish first.
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))))
    const result = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze()
    expect(
      result.violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(' ')} :: ${n.failureSummary?.split('\n')[1] ?? ''}`)),
    ).toEqual([])
  })
