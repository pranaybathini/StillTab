/* global URL, console */
/**
 * Full-screen screenshots of one believable setup: three profiles (Work, Study, Home), three screens each.
 *   npm run build -w @stilltab/extension && node apps/extension/scripts/capture-setup-shots.mjs
 * Output: apps/web/public/setups/<profile>-<screen>.jpg (1440x900). Sample data only.
 */
import { chromium } from '@playwright/test'
import { mkdtemp, rm, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const EXT = fileURLToPath(new URL('../.output/chrome-mv3', import.meta.url))
const OUT = fileURLToPath(new URL('../../web/public/setups/', import.meta.url))
await mkdir(OUT, { recursive: true })

const dir = await mkdtemp(join(tmpdir(), 'st-setup-'))
const ctx = await chromium.launchPersistentContext(dir, {
  channel: 'chromium',
  headless: true,
  viewport: { width: 1440, height: 900 },
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
})
const w = ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent('serviceworker'))
const p = await ctx.newPage()
await p.goto(`chrome-extension://${new URL(w.url()).host}/newtab.html`)
await p.waitForTimeout(1800)
await p
  .getByRole('button', { name: 'Dismiss' })
  .click()
  .catch(() => {})

const settle = (ms = 800) => p.waitForTimeout(ms)
const dock = () => p.getByRole('navigation', { name: 'Dock' })
const settings = async (tab) => {
  await p.mouse.move(720, 895)
  await settle(700) // reveals an auto-hidden dock
  if (!(await p.getByText('Make it yours').count())) await p.getByRole('button', { name: 'Settings' }).click()
  await settle(500)
  await p.getByText(tab, { exact: true }).first().click()
  await settle(500)
}
const closePanels = async () => {
  await p.keyboard.press('Escape')
  await settle(500)
}
const addWidgets = async (names) => {
  await p.getByRole('button', { name: 'Widgets' }).click()
  await settle(400)
  for (const n of names)
    await p
      .getByRole('button', { name: new RegExp(`^${n}`) })
      .first()
      .click()
  await p.keyboard.press('Escape')
  await settle(500)
}
const pin = async (name) => {
  const b = dock()
    .getByRole('button', { name: new RegExp(`^${name}( |$)`) })
    .first()
  if ((await b.count()) && !/on the page/.test((await b.getAttribute('aria-label')) ?? '')) await b.click()
  await settle(500)
}
/** Adds a widget: from the dock if it lives there, else from the picker. */
const add = async (...names) => {
  for (const n of names) {
    if (
      await dock()
        .getByRole('button', { name: new RegExp(`^${n}( |$)`) })
        .count()
    )
      await pin(n)
    else await addWidgets([n])
  }
}
const goScreen = async (name) => {
  await p.getByRole('button', { name: 'Search and commands' }).click()
  await settle(300)
  await p.keyboard.type(`Go to screen: ${name}`)
  await settle(300)
  await p.keyboard.press('Enter')
  await settle(900)
}
const tasks = async (list) => {
  await pin('Tasks')
  for (const t of list) {
    const b = p.getByLabel('Add a task')
    await b.fill(t)
    await b.press('Enter')
  }
  await settle(400)
}
const days = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
const look = async (photo, theme) => {
  await settings('Photo')
  await p.getByText(photo, { exact: true }).first().scrollIntoViewIfNeeded()
  await p.getByText(photo, { exact: true }).first().click()
  await settle(500)
  await settings('Style')
  await p.getByText(theme, { exact: true }).first().click()
  await settle(500)
}
const screens = async () => {
  await settings('Profiles')
  await p.getByRole('button', { name: 'Add a screen' }).scrollIntoViewIfNeeded()
  await p.getByRole('button', { name: 'Add a screen' }).click()
  await settle(400)
  await p.getByRole('button', { name: 'Add a screen' }).click()
  await settle(400)
  await closePanels()
}
const shot = async (name) => {
  await settle(900)
  await p.screenshot({ path: join(OUT, `${name}-v2.jpg`), type: 'jpeg', quality: 80 })
  console.log('ok', name)
}
const newProfile = async (name) => {
  await settings('Profiles')
  await p.getByLabel('Name', { exact: true }).first().fill(name)
  await p.getByRole('button', { name: 'Start fresh' }).click()
  await settle(1800)
  await closePanels()
}

const drag = async (from, to) => {
  await p.mouse.move(from.x, from.y)
  await p.mouse.down()
  await p.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 8 })
  await p.mouse.move(to.x, to.y, { steps: 8 })
  await p.mouse.up()
  await settle(500)
}
const centre = async (loc) => {
  const b = await loc.boundingBox()
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}
/** Moves a widget so its drag handle lands at (x, y), then optionally grows it by (dw, dh) from its corner grip. */
const place = async (name, x, y, dw = 0, dh = 0) => {
  const h = p.getByRole('button', { name: new RegExp(`^Move ${name}`) }).first()
  await drag(await centre(h), { x, y })
  if (dw || dh) {
    const grips = p.getByRole('button', { name: /^Resize widget/ })
    const idx = await p
      .getByRole('button', { name: /^Move / })
      .evaluateAll((els, n) => els.findIndex((e) => e.getAttribute('aria-label')?.startsWith(`Move ${n}`)), name)
    const g = await centre(grips.nth(idx))
    await drag(g, { x: g.x + dw, y: g.y + dh })
  }
}
const note = async (text) => {
  await p.locator('textarea').first().fill(text)
}
const intent = async (text) => {
  const i = p.getByPlaceholder('Finish the first draft, slowly')
  await i.fill(text)
  await i.press('Enter')
}
const grat = async (text) => {
  const g = p.getByPlaceholder('A long walk, a good coffee')
  await g.fill(text)
  await g.press('Enter')
}
const count = async (label, d) => {
  await p.getByPlaceholder('Holiday in Lisbon').fill(label)
  await p.locator('input[type=date]').first().fill(days(d))
}

/** Switches on the page for the CURRENT screen: pass the names to turn off (Clock, Date, Greeting, Search, Shortcuts, Quote). */
const hide = async (...names) => {
  await settings('Layout')
  for (const n of names) await p.getByRole('switch', { name: n, exact: true }).first().setChecked(false)
  await settle(400)
  await closePanels()
}
const composition = async (label) => {
  await settings('Layout')
  await p.getByRole('radio', { name: new RegExp(label) }).click()
  await settle(500)
  await closePanels()
}
const autoHideDock = async (on) => {
  await settings('Layout')
  await p.getByRole('switch', { name: 'Hide until I move to the edge' }).setChecked(on)
  await settle(400)
  await closePanels()
  if (on) await p.mouse.move(720, 300)
}
const site = async (name, url) => {
  await p.getByRole('button', { name: 'Widgets' }).click()
  await settle(400)
  await p
    .getByRole('button', { name: /Add a website/ })
    .first()
    .click()
  await settle(400)
  await p.getByPlaceholder('My site').fill(name)
  await p.getByPlaceholder('wikipedia.org').fill(url)
  await p.getByRole('button', { name: 'Add website' }).click()
  await settle(1500)
  await pin(name)
  await settle(3000)
}

try {
  // WORK: centred. Screen 1 full; screen 2 has no clock, a digital world clock instead; screen 3 is stripped bare and filled
  await settings('Profiles')
  await p.getByRole('button', { name: 'Rename Main' }).click()
  await p.getByLabel('Profile name').fill('Work')
  await p.getByRole('button', { name: 'Save name' }).click()
  await settle(500)
  await closePanels()
  await look('Peaks in the mist', 'Midnight')
  await screens()
  await closePanels()
  await addWidgets(['Intention'])
  await intent('Ship the Q4 report')
  await place('Intention', 720, 90)
  await tasks(['Send the Q4 report', 'Review pull requests', 'Book the offsite venue', 'Reply to Dana'])
  await place('Tasks', 130, 600, 60, 60)
  await shot('work-1')
  await goScreen('Screen 2')
  await hide('Clock', 'Date', 'Greeting', 'Quote')
  await add('World clocks', 'Focus')
  await place('World clocks', 700, 300, 120, 40)
  await place('Focus', 1290, 640, 0, 20)
  await shot('work-2')
  await goScreen('Screen 3')
  await hide('Clock', 'Date', 'Greeting', 'Search', 'Shortcuts', 'Quote')
  await add('Notes', 'Countdown')
  await note('Monday sync:\n- budget sign-off by Thursday\n- Maya owns the venue\n- demo script, first draft\n- book the room for Friday')
  await place('Notes', 130, 100, 80, 200)
  await count('Q4 review', 22)
  await place('Countdown', 1290, 110, 40, 0)
  await site('Kanban', 'https://en.m.wikipedia.org/wiki/Kanban')
  await place('Kanban', 720, 100, 360, 520)
  await shot('work-3')

  // STUDY: anchored (the page sits low and left); the dock hides until you reach for it
  await newProfile('Study')
  await look('Green valley at sunset', 'Paper')
  await screens()
  await closePanels()
  await add('Countdown')
  await count('Final exam', 19)
  await composition('Anchored')
  await place('Countdown', 1290, 100, 60, 0)
  await autoHideDock(true)
  await shot('study-1')
  await autoHideDock(false)
  await goScreen('Screen 2')
  await hide('Quote', 'Greeting')
  await add('Focus', 'Breathe')
  await place('Focus', 1290, 110, 40, 40)
  await place('Breathe', 1290, 520, 0, 40)
  await autoHideDock(true)
  await shot('study-2')
  await autoHideDock(false)
  await goScreen('Screen 3')
  await hide('Search', 'Shortcuts', 'Date')
  await addWidgets(['Notes'])
  await note(
    'Chapter 6, key ideas:\n- supply and demand shift together\n- elasticity: how much, not which way\n- practice set 4 on Friday\n- ask about the case study',
  )
  await place('Notes', 1000, 110, 120, 200)
  await tasks(['Read chapter 7', 'Flash cards, set B', 'Email Prof. Rao'])
  await place('Tasks', 1290, 560, 20, 40)
  await autoHideDock(true)
  await shot('study-3')
  await autoHideDock(false)

  // HOME: centred. Each screen drops something different
  await newProfile('Home')
  await look('Pink dusk on the surf', 'Bloom')
  await screens()
  await closePanels()
  await addWidgets(['Gratitude'])
  await grat('Coffee with Priya before the rain')
  await place('Gratitude', 720, 90, 120, 0)
  await shot('home-1')
  await goScreen('Screen 2')
  await hide('Greeting', 'Quote', 'Search')
  await tasks(['Oat milk', 'Call Mum', 'Water the plants', 'Pick up the parcel'])
  await place('Tasks', 130, 100, 40, 80)
  await add('Countdown')
  await count('Holiday in Lisbon', 41)
  await place('Countdown', 1290, 600, 0, 20)
  await shot('home-2')
  await goScreen('Screen 3')
  await hide('Clock', 'Date', 'Greeting', 'Quote', 'Shortcuts')
  await addWidgets(['Notes', 'World clocks'])
  await note('Saturday:\n- farmers market, then the long walk\n- pasta for six\n- finish the book')
  await place('Notes', 130, 110, 60, 120)
  await place('World clocks', 130, 560, 40, 0)
  await site('Lisbon', 'https://en.m.wikipedia.org/wiki/Lisbon')
  await place('Lisbon', 1010, 100, 320, 440)
  await shot('home-3')
} catch (e) {
  console.log('FAIL', String(e).split('\n').slice(0, 3).join(' | '))
  await p.screenshot({ path: join(OUT, '_fail.jpg') })
} finally {
  await ctx.close()
  await rm(dir, { recursive: true, force: true })
}
