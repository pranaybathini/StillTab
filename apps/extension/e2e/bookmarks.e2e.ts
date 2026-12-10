import { expect, test, type Page } from '@playwright/test'
import { mockWeatherServices } from './mockWeatherServices'

// The web build has no browser bookmarks, so a small fake of Chrome's API stands in. `granted` is what the permission prompt answers.
const fakeChrome = (granted: boolean) => {
  const folder = (id: string, title: string, children: unknown[]) => ({ id, title, children })
  const mark = (id: string, parentId: string, title: string, url: string) => ({ id, parentId, title, url })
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
      getRecent: async () => items,
      search: async (q: string) => items.filter((i) => i.title.toLowerCase().includes(q.toLowerCase())),
      getTree: async () => [folder('0', '', [folder('10', 'Learning', []), folder('11', 'Cooking', []), folder('12', 'Empty', [])])],
      getChildren: async (id: string) =>
        id === '10'
          ? [folder('13', 'Languages', []), items[0], items[2]]
          : id === '11'
            ? [items[1]]
            : id === '13'
              ? [mark('4', '13', 'Go tour', 'https://go.dev/tour/')]
              : [],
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
  const rows = page.getByRole('list', { name: 'Recent bookmarks' }).getByRole('link')
  await expect(rows).toHaveCount(3)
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
  const rows = page.getByRole('list', { name: 'Recent bookmarks' }).getByRole('link')
  await expect(rows).toHaveCount(3)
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

test('Folders view browses the tree: folders first, drill in, go back, empty folder', async ({ page }) => {
  await open(page, true)
  await page.getByRole('button', { name: 'Show my bookmarks' }).click()
  await page.getByRole('button', { name: 'Folders' }).click()
  const list = page.getByRole('list', { name: 'Folder contents' })
  await expect(list.getByRole('button')).toHaveText(['Learning', 'Cooking', 'Empty'])
  await list.getByRole('button', { name: 'Learning' }).click()
  await expect(list.getByRole('listitem')).toHaveText([/Languages/, /Rust book/, /Rust playground/]) // the subfolder comes first
  await list.getByRole('button', { name: 'Languages' }).click()
  await expect(list.getByRole('link')).toHaveText([/Go tour/])
  await page.getByRole('button', { name: /Learning \/ Languages/ }).click() // Back one level
  await expect(list.getByRole('button', { name: 'Languages' })).toBeVisible()
  await page
    .getByRole('button', { name: /Learning/ })
    .first()
    .click()
  await list.getByRole('button', { name: 'Empty' }).click()
  await expect(page.getByText('This folder is empty.')).toBeVisible()
})

test('typing a search leaves the folder view, and clearing it comes back to the same folder', async ({ page }) => {
  await open(page, true)
  await page.getByRole('button', { name: 'Show my bookmarks' }).click()
  await page.getByRole('button', { name: 'Folders' }).click()
  await page.getByRole('list', { name: 'Folder contents' }).getByRole('button', { name: 'Cooking' }).click()
  await page.getByLabel('Search bookmarks').fill('rust')
  await expect(page.getByRole('list', { name: 'Matching bookmarks' }).getByRole('link')).toHaveCount(2)
  await page.getByLabel('Search bookmarks').fill('')
  await expect(page.getByRole('list', { name: 'Folder contents' }).getByRole('link')).toHaveText([/Recipes/])
})
