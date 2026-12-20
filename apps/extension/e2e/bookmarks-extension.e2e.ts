import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, expect, type BrowserContext, type Page } from '@playwright/test'
import { dismissWelcome, test } from './test'

/** The real extension against Chrome's real bookmarks. The prompt cannot be clicked, so this copy has the permission from install. */
let context: BrowserContext
let dir: string
let page: Page

test.beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'stilltab-bm-'))
  const ext = join(dir, 'ext')
  await cp(join(process.cwd(), '.output/chrome-mv3'), ext, { recursive: true })
  const manifest = JSON.parse(await readFile(join(ext, 'manifest.json'), 'utf8'))
  manifest.permissions.push('bookmarks')
  manifest.optional_permissions = manifest.optional_permissions.filter((p: string) => p !== 'bookmarks')
  await writeFile(join(ext, 'manifest.json'), JSON.stringify(manifest))
  context = await chromium.launchPersistentContext(join(dir, 'profile'), {
    channel: 'chromium',
    viewport: { width: 1440, height: 900 },
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
  })
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'))
  page = await context.newPage()
  await dismissWelcome(page)
  await page.goto(`chrome-extension://${new URL(worker.url()).host}/newtab.html`)
  await page.evaluate(async () => {
    const api = (globalThis as unknown as { chrome: { bookmarks: { create(n: object): Promise<{ id: string }> } } }).chrome.bookmarks
    const work = await api.create({ parentId: '1', title: 'Work' })
    await api.create({ parentId: work.id, title: 'Release notes', url: 'https://vercel.com/docs' })
    await api.create({ parentId: '1', title: 'GitHub', url: 'https://github.com/' })
  })
  // Turn the widget on in saved data; the picker has its own tests.
  const read = () =>
    page.evaluate(async () => {
      const api = (globalThis as unknown as { chrome: { storage: { local: { get(k: string): Promise<Record<string, string>> } } } }).chrome
      return (await api.storage.local.get('stilltab:workspace'))['stilltab:workspace']
    })
  await expect.poll(read).toBeTruthy()
  const saved = JSON.parse(await read())
  saved.state.enabled.push('bookmarks')
  await page.evaluate(async (json) => {
    const api = (globalThis as unknown as { chrome: { storage: { local: { set(v: object): Promise<void> } } } }).chrome
    await api.storage.local.set({ 'stilltab:workspace': json })
  }, JSON.stringify(saved))
  await page.reload()
  await page
    .getByRole('navigation', { name: 'Dock' })
    .getByRole('button', { name: /^Bookmarks/ })
    .click()
  await page.getByRole('button', { name: 'Recent', exact: true }).click()
})

test.afterEach(async () => {
  await context.close()
  await rm(dir, { recursive: true, force: true })
})

const list = (name: string) => page.getByRole('list', { name }).locator('[data-row]')
const menuOf = async (title: string, item: string) => {
  await page.getByRole('button', { name: `Actions for ${title}` }).click()
  await page.getByRole('menuitem', { name: item }).click()
}

test('favourites, edits, moves and deletes go to Chrome, and outside changes show up', async () => {
  await expect(list('Recent bookmarks')).toHaveCount(2)
  await menuOf('GitHub', 'Add to favourites')
  await expect(page.getByRole('list', { name: 'Favourites' })).toContainText('GitHub')

  await menuOf('GitHub', 'Edit…')
  const dialog = page.getByRole('dialog', { name: 'Edit' })
  await dialog.getByLabel('Name').fill('Code')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(list('Recent bookmarks').filter({ hasText: 'Code' })).toHaveCount(1)

  await menuOf('Code', 'Move to…')
  const move = page.getByRole('dialog', { name: 'Move to folder' })
  await move.getByLabel('Folder').selectOption({ label: 'Bookmarks bar / Work' })
  await move.getByRole('button', { name: 'Move' }).click()
  await expect(list('Recent bookmarks').filter({ hasText: 'Code' })).toContainText('Work · github.com')

  await menuOf('Code', 'Delete…')
  await page.getByRole('dialog', { name: 'Delete' }).getByRole('button', { name: 'Delete' }).click()
  await expect(list('Recent bookmarks')).toHaveCount(1)

  await page.evaluate(() =>
    (globalThis as unknown as { chrome: { bookmarks: { create(n: object): Promise<unknown> } } }).chrome.bookmarks.create({
      parentId: '1',
      title: 'Added elsewhere',
      url: 'https://example.com/',
    }),
  )
  await expect(list('Recent bookmarks').filter({ hasText: 'Added elsewhere' })).toHaveCount(1)
})

test('the icons view keeps the groups and stays after a reload', async () => {
  await page.getByRole('button', { name: 'Show as icons' }).click()
  await expect(list('Code')).toHaveCount(2)
  await page.reload()
  await page
    .getByRole('navigation', { name: 'Dock' })
    .getByRole('button', { name: /^Bookmarks/ })
    .click()
  await page.getByRole('button', { name: 'Code', exact: true }).click()
  await expect(list('Code')).toHaveCount(2)
  await page.getByRole('button', { name: 'Show as list' }).click()
  await expect(page.getByRole('list', { name: 'Code' })).toContainText('GitHub')
})

test('groups sort by website and by choice, and a deleted folder leaves every view', async () => {
  await page.getByRole('button', { name: 'Groups', exact: true }).click()
  await expect(page.getByRole('list', { name: 'Code' }).getByRole('link')).toHaveCount(2)

  await page.getByRole('link', { name: 'Release notes' }).click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Change group…' }).click()
  const dialog = page.getByRole('dialog', { name: 'Change group' })
  await dialog.getByLabel('Or a new group').fill('Daily')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await page.getByRole('button', { name: 'Daily', exact: true }).click()
  await expect(page.getByRole('list', { name: 'Daily' })).toContainText('Release notes')
  await expect(page.getByRole('list', { name: 'Code' })).toHaveCount(0)

  // Delete the folder the way Chrome's own bookmark manager does, while the widget is open.
  await page.evaluate(async () => {
    const api = (
      globalThis as unknown as {
        chrome: { bookmarks: { search(q: object): Promise<{ id: string }[]>; removeTree(id: string): Promise<void> } }
      }
    ).chrome.bookmarks
    const [work] = await api.search({ title: 'Work' })
    await api.removeTree(work.id)
  })
  await expect(page.getByRole('list', { name: 'Daily' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Recent', exact: true }).click()
  await expect(list('Recent bookmarks')).toHaveCount(1)
  await page.getByRole('searchbox').fill('Release')
  await expect(page.getByText('No bookmarks match')).toBeVisible()
})

test('dragging a bookmark onto a folder moves it in Chrome', async () => {
  await page.getByRole('button', { name: 'Folders', exact: true }).click()
  await page.getByRole('button', { name: /^Bookmarks bar/ }).click()
  await page.getByRole('link', { name: /GitHub/ }).dragTo(page.getByRole('button', { name: /^Work/ }))
  const parent = () =>
    page.evaluate(async () => {
      const api = (
        globalThis as unknown as {
          chrome: { bookmarks: { search(q: object): Promise<{ parentId: string }[]>; get(id: string): Promise<{ title: string }[]> } }
        }
      ).chrome.bookmarks
      const [hit] = await api.search({ url: 'https://github.com/' })
      return (await api.get(hit.parentId))[0].title
    })
  await expect.poll(parent).toBe('Work')
})
