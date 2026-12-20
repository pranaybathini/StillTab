import { expect, type Page } from '@playwright/test'
import { test } from './test'
import { mockWeatherServices } from './mockWeatherServices'

// The web build has no browser bookmarks, so a small fake of Chrome's API stands in. `granted` is what the permission prompt answers.
const fakeChrome = (granted: boolean) => {
  const folder = (id: string, title: string, children: unknown[]) => ({ id, title, children })
  const mark = (id: string, parentId: string, title: string, url: string) => ({
    id,
    parentId,
    title,
    url,
    dateAdded: id === '4' ? 0 : 100 - Number(id),
  })
  const items = [
    mark('1', '10', 'Rust book', 'https://doc.rust-lang.org/book/'),
    mark('2', '11', 'Recipes', 'https://www.example.com/recipes'),
    mark('3', '10', 'Rust playground', 'https://play.rust-lang.org/'),
  ]
  let allowed = false
  ;(window as unknown as { chrome: unknown }).chrome = {
    runtime: { id: 'fake', getURL: (p: string) => `chrome-extension://fake${p}` },
    permissions: {
      contains: async () => allowed,
      request: async () => (allowed = granted),
    },
    bookmarks: {
      getTree: async () => [
        folder('0', '', [
          folder('10', 'Learning', [folder('13', 'Languages', [mark('4', '13', 'Go tour', 'https://go.dev/tour/')]), items[0], items[2]]),
          folder('11', 'Cooking', [items[1]]),
          folder('12', 'Empty', []),
        ]),
      ],
    },
  }
}

const open = async (page: Page, granted: boolean) => {
  const log: string[] = []
  page.on('console', (m) => log.push(`${m.type()}: ${m.text()}`))
  page.on('pageerror', (e) => log.push(`pageerror: ${e.message}`))
  await page.addInitScript(fakeChrome, granted)
  await mockWeatherServices(page)
  await page.goto('/')
  await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
  await page
    .waitForFunction(() => localStorage.getItem('stilltab:workspace') !== null, undefined, { timeout: 15_000 })
    .catch(async (e) => {
      // Say what the page was doing, since a CI run leaves nothing else to look at.
      const seen = await page
        .evaluate(() => ({ keys: Object.keys(localStorage), body: document.body.innerText.slice(0, 300) }))
        .catch(() => 'page gone')
      throw new Error(`${e.message}\nlog: ${log.join(' | ').slice(0, 1500)}\npage: ${JSON.stringify(seen)}`)
    })
  await page.evaluate(() => {
    const j = JSON.parse(localStorage.getItem('stilltab:workspace')!)
    j.state.enabled = [...j.state.enabled, 'bookmarks']
    localStorage.setItem('stilltab:workspace', JSON.stringify(j))
  })
  await page.reload()
  await page
    .getByRole('navigation', { name: 'Dock' })
    .getByRole('button', { name: /^Bookmarks/ })
    .click()
}

test('shows each bookmark with its folder and site, and filters as you type', async ({ page }) => {
  await open(page, true)
  await page.getByRole('button', { name: 'Show my bookmarks' }).click()
  await page.getByRole('button', { name: 'Recent', exact: true }).click()
  const rows = page.getByRole('list', { name: 'Recent bookmarks' }).getByRole('link')
  await expect(rows).toHaveCount(4)
  await expect(rows.first()).toContainText('Learning · doc.rust-lang.org')
  await expect(rows.nth(1)).toContainText('Cooking · example.com')
  await page.getByLabel('Search bookmarks').fill('rust')
  await expect(page.getByRole('list', { name: 'Matching bookmarks' }).getByRole('link')).toHaveCount(2)
  await page.getByLabel('Search bookmarks').fill('zzz')
  await expect(page.getByText('No bookmarks match “zzz”.')).toBeVisible()
})

test('arrow keys move through the results and back to the search box', async ({ page }) => {
  await open(page, true)
  await page.getByRole('button', { name: 'Show my bookmarks' }).click()
  await page.getByRole('button', { name: 'Recent', exact: true }).click()
  const rows = page.getByRole('list', { name: 'Recent bookmarks' }).getByRole('link')
  await expect(rows).toHaveCount(4)
  await page.getByLabel('Search bookmarks').focus()
  await page.keyboard.press('ArrowDown')
  await expect(rows.first()).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(rows.nth(1)).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await expect(page.getByLabel('Search bookmarks')).toBeFocused()
})

test('declining the permission says so and offers another try', async ({ page }) => {
  await open(page, false)
  await page.getByRole('button', { name: 'Show my bookmarks' }).click()
  await expect(page.getByText('Permission wasn’t granted')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
})

const rowsOf = (page: Page) => page.getByRole('list', { name: 'Folder contents' }).locator('[data-row]')

test('Folders view browses the tree: folders first, drill in, breadcrumbs, empty folder', async ({ page }) => {
  await open(page, true)
  await page.getByRole('button', { name: 'Show my bookmarks' }).click()
  await page.getByRole('button', { name: 'Recent', exact: true }).click()
  await page.getByRole('button', { name: 'Folders' }).click()
  await expect(rowsOf(page)).toHaveText([/Learning/, /Cooking/, /Empty/])
  await rowsOf(page).filter({ hasText: 'Learning' }).click()
  await expect(rowsOf(page)).toHaveText([/Languages/, /Rust book/, /Rust playground/]) // the subfolder comes first
  await rowsOf(page).filter({ hasText: 'Languages' }).click()
  await expect(rowsOf(page)).toHaveText([/Go tour/])
  const path = page.getByRole('navigation', { name: 'Folder path' })
  await path.getByRole('button', { name: 'Back' }).click()
  await expect(rowsOf(page).filter({ hasText: 'Languages' })).toBeVisible()
  await path.getByRole('button', { name: 'Folders' }).click()
  await rowsOf(page).filter({ hasText: 'Empty' }).click()
  await expect(page.getByText('This folder is empty.')).toBeVisible()
})

test('typing a search leaves the folder view, and clearing it comes back to the same folder', async ({ page }) => {
  await open(page, true)
  await page.getByRole('button', { name: 'Show my bookmarks' }).click()
  await page.getByRole('button', { name: 'Recent', exact: true }).click()
  await page.getByRole('button', { name: 'Folders' }).click()
  await rowsOf(page).filter({ hasText: 'Cooking' }).click()
  await page.getByLabel('Search bookmarks').fill('rust')
  await expect(page.getByRole('list', { name: 'Matching bookmarks' }).getByRole('link')).toHaveCount(2)
  await page.getByLabel('Search bookmarks').press('Escape')
  await expect(rowsOf(page)).toHaveText([/Recipes/])
})
