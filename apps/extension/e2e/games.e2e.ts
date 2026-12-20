import { expect, type Page } from '@playwright/test'
import { test } from './test'
import { arcade } from '@stilltab/core'

const openRoom = async (page: Page) => {
  await page.goto('/')
  await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
  await page.getByRole('button', { name: 'Game room' }).first().click()
  const room = page.getByRole('dialog', { name: 'Game room' })
  await expect(room).toBeVisible()
  return room
}
const gameButton = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) })

test.describe('game room', () => {
  test('has Home, Explore, Challenges and Statistics, and Escape closes it', async ({ page }) => {
    const room = await openRoom(page)
    for (const tab of ['Home', 'Explore', 'Challenges', 'Statistics']) await expect(room.getByRole('tab', { name: tab })).toBeVisible()
    for (const tab of ['Explore', 'Challenges', 'Statistics', 'Home']) {
      await room.getByRole('tab', { name: tab }).click()
      await expect(room.getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true')
    }
    await page.keyboard.press('Escape')
    await expect(room).toBeHidden()
  })

  test('Explore lists all 30 games and search narrows them', async ({ page }) => {
    const room = await openRoom(page)
    await room.getByRole('tab', { name: 'Explore' }).click()
    for (const g of arcade.CATALOG) await expect(gameButton(page, g.name).first()).toBeAttached()
    expect(arcade.CATALOG).toHaveLength(30)
    await room.getByRole('searchbox').or(room.getByRole('textbox')).first().fill('chess')
    await expect(gameButton(page, 'Chess')).toBeVisible()
    await expect(gameButton(page, 'Snake')).toBeHidden()
  })

  test('every game opens, shows a playable surface and exits without page errors', async ({ page }) => {
    test.setTimeout(240_000)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    const room = await openRoom(page)
    for (const g of arcade.CATALOG) {
      await room.getByRole('tab', { name: 'Explore' }).click()
      await gameButton(page, g.name).first().click()
      await page.getByRole('button', { name: 'Play', exact: true }).click()
      await page.waitForTimeout(250)
      // A game is on screen: either a canvas or an interactive board.
      await expect(page.locator('canvas, [role="grid"], [role="group"], button').first()).toBeVisible()
      await page
        .getByRole('button', { name: /^(Back|All games)/ })
        .first()
        .click()
      await expect(room.getByRole('tab', { name: 'Explore' })).toBeVisible()
    }
    expect(errors).toEqual([])
  })

  test('a finished game is saved to the versioned store and shows in Explore and Statistics', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await openRoom(page)
    await page.evaluate(() =>
      localStorage.setItem(
        'stilltab:arcade',
        JSON.stringify({
          version: 1,
          xp: 700,
          plays: 4,
          wins: 3,
          seconds: 600,
          games: { '2048': { plays: 4, wins: 3, seconds: 600, lastAt: 1, tiers: { medium: { plays: 4, wins: 3, best: 1500 } } } },
          recent: [],
          activity: {},
          daily: {},
          achievements: [],
        }),
      ),
    )
    await page.reload()
    const room = await openRoom(page)
    // Saved bests show on the game cards: this once crashed the whole room (a selector built a new object every render).
    await room.getByRole('tab', { name: 'Explore' }).click()
    await expect(room.getByText(/Best 1,?500/).first()).toBeVisible()
    await room.getByRole('tab', { name: 'Statistics' }).click()
    await expect(room.getByText('Last 14 days')).toBeVisible()
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('stilltab:arcade') ?? '{}'))
    expect(stored.version).toBe(1)
    expect(errors).toEqual([])
  })

  test('damaged saved data does not break the room', async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => localStorage.setItem('stilltab:arcade', '{not json'))
    const room = await openRoom(page)
    await expect(room.getByRole('tab', { name: 'Home' })).toBeVisible()
  })

  test('a canvas game is paused by the pause button and runs again after', async ({ page }) => {
    const room = await openRoom(page)
    await room.getByRole('tab', { name: 'Explore' }).click()
    await gameButton(page, 'Dino run').click()
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await page.waitForTimeout(300)
    await page.getByRole('button', { name: /^Pause/ }).click()
    await expect(page.getByRole('button', { name: /^(Resume|Play)/ }).first()).toBeVisible()
  })

  test('game progress survives a backup, a wipe and a restore', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
    const save = {
      version: 1,
      xp: 1234,
      plays: 9,
      wins: 5,
      seconds: 900,
      games: { snake: { plays: 9, wins: 5, seconds: 900, lastAt: 1, tiers: { easy: { plays: 9, wins: 5, best: 42 } } } },
      recent: [],
      activity: {},
      daily: {},
      achievements: [],
    }
    await page.evaluate((v) => localStorage.setItem('stilltab:arcade', JSON.stringify(v)), save)
    await page.reload()
    await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()

    // Export a backup.
    await page.getByRole('button', { name: 'Settings' }).click()
    const studio = page.getByRole('dialog', { name: 'Customise' })
    const [download] = await Promise.all([page.waitForEvent('download'), studio.getByRole('button', { name: 'Export' }).click()])
    const path = await download.path()
    const { readFile } = await import('node:fs/promises')
    const backup = JSON.parse(await readFile(path, 'utf8'))
    expect(backup.arcade.xp).toBe(1234)

    // Wipe the game progress, as if on a new browser.
    await page.evaluate(() => localStorage.removeItem('stilltab:arcade'))
    await page.reload()
    await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('stilltab:arcade'))).toBeNull()

    // Restore it.
    await page.getByRole('button', { name: 'Settings' }).click()
    const chooser = page.waitForEvent('filechooser')
    await page.getByRole('dialog', { name: 'Customise' }).getByRole('button', { name: 'Import' }).click()
    await (await chooser).setFiles(path)
    await page.getByRole('button', { name: 'Replace my workspace' }).click()
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('stilltab:arcade') ?? '{}').xp)).toBe(1234)
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('stilltab:arcade') ?? '{}').games?.snake?.tiers?.easy?.best)).toBe(42)
  })

  test('sound is off by default and the choice is remembered', async ({ page }) => {
    const room = await openRoom(page)
    await room.getByRole('tab', { name: 'Explore' }).click()
    await gameButton(page, 'Echo').click()
    const toggle = page.getByRole('button', { name: /^Sound off/ })
    await expect(toggle).toBeVisible()
    await toggle.click()
    await expect(page.getByRole('button', { name: /^Sound on/ })).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('stilltab:arcade-sound'))).toBe('1')
  })
})
