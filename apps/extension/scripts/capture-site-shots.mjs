/* global URL, process, console, document, getComputedStyle */
/**
 * Captures the screenshots used on the website's feature pages from the BUILT extension.
 *   npm run build -w @stilltab/extension && node apps/extension/scripts/capture-site-shots.mjs [slug ...]
 * Each shot runs in a fresh browser profile with sample data only. Output: apps/web/public/blog/<slug>.jpg (1440x900).
 */
import { chromium } from '@playwright/test'
import { cp, mkdtemp, rm, mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const EXT = fileURLToPath(new URL('../.output/chrome-mv3', import.meta.url))
const OUT = fileURLToPath(new URL('../../web/public/blog/', import.meta.url))
await mkdir(OUT, { recursive: true })

/** The bookmark shots need the permission from install, since the prompt cannot be clicked. */
const BOOKMARK_SHOTS = new Set(['bookmarks', 'bookmark-groups', 'whats-new-0-2', 'setup-bookmarks'])
const WITH_BOOKMARKS = await mkdtemp(join(tmpdir(), 'st-ext-'))
await cp(EXT, WITH_BOOKMARKS, { recursive: true })
{
  const file = join(WITH_BOOKMARKS, 'manifest.json')
  const manifest = JSON.parse(await readFile(file, 'utf8'))
  manifest.permissions.push('bookmarks')
  manifest.optional_permissions = manifest.optional_permissions.filter((x) => x !== 'bookmarks')
  await writeFile(file, JSON.stringify(manifest))
}

async function session(fn, ext) {
  const dir = await mkdtemp(join(tmpdir(), 'st-shot-'))
  const ctx = await chromium.launchPersistentContext(dir, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
  })
  try {
    const w = ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent('serviceworker'))
    const p = await ctx.newPage()
    await p.goto(`chrome-extension://${new URL(w.url()).host}/newtab.html`)
    await p.waitForTimeout(1800)
    await p
      .getByRole('button', { name: 'Start minimal' })
      .click()
      .catch(() => {})
    await p
      .getByRole('button', { name: /^Dismiss/ })
      .click({ timeout: 2000 })
      .catch(() => {})
    await fn(p)
  } finally {
    await ctx.close()
    await rm(dir, { recursive: true, force: true })
  }
}

const dock = (p) => p.getByRole('navigation', { name: 'Dock' })
const settle = (p, ms = 900) => p.waitForTimeout(ms)
const openSettings = async (p, tab) => {
  await p.getByRole('button', { name: 'Settings' }).click()
  await settle(p, 500)
  if (tab) await p.getByText(tab, { exact: true }).first().click()
  await settle(p, 500)
}
const scrollTo = async (p, text) => {
  await p.getByText(text, { exact: true }).first().scrollIntoViewIfNeeded()
  await settle(p, 400)
}
const addWidgets = async (p, names) => {
  await p.getByRole('button', { name: 'Widgets' }).click()
  await settle(p, 400)
  for (const n of names)
    await p
      .getByRole('button', { name: new RegExp(`^${n}`) })
      .first()
      .click()
  await p.keyboard.press('Escape')
  await settle(p, 500)
}
// Widgets added from the picker are already on the page; this only waits for them to settle.
const showWidget = (p) => settle(p)

/** A fresh profile has no site icons cached; visiting a site once puts its icon there. */
const visit = async (p, hosts) => {
  const tab = await p.context().newPage()
  for (const host of hosts) await tab.goto(`https://${host}/`, { waitUntil: 'load', timeout: 15_000 }).catch(() => {})
  await tab.close()
}
const SAMPLE_HOSTS = 'instagram.com reddit.com figma.com notion.so linear.app github.com youtube.com spotify.com wikipedia.org'.split(' ')

const sampleBookmarks = async (p) => {
  await visit(p, SAMPLE_HOSTS)
  await p.evaluate(async (hosts) => {
    const api = globalThis.chrome.bookmarks
    for (const host of hosts) {
      const name = host.split('.')[0]
      await api.create({ parentId: '1', title: name[0].toUpperCase() + name.slice(1), url: `https://${host}/` })
    }
  }, SAMPLE_HOSTS)
}

/** Writes settings straight into the saved workspace: quicker and steadier than clicking through the panel. */
const compose = async (p, patch) => {
  await p.evaluate(async (patch) => {
    const key = 'stilltab:workspace'
    const saved = JSON.parse((await globalThis.chrome.storage.local.get(key))[key])
    const pinned = [...(patch.pinned?.left ?? []), ...(patch.pinned?.right ?? [])]
    Object.assign(saved.state, patch, { hintDismissed: true, enabled: [...new Set([...saved.state.enabled, ...pinned])] })
    await globalThis.chrome.storage.local.set({ [key]: JSON.stringify(saved) })
  }, patch)
  await p.reload()
  await settle(p, 2500)
}
const GLASS = {
  backgroundId: 'green-hills',
  pinned: { left: ['tasks'], right: ['notes'] },
  note: 'Thursday\n- send the draft\n- book the train',
  tasks: ['Reply to Sam', 'Water the plants', 'Plan the week'].map((title, i) => ({ id: `t${i}`, title, done: false, createdAt: i + 1 })),
}
const QUIET = { backgroundId: 'mist-ridge', layout: 'quiet', quietSoundButton: true }

/** slug -> async (page) */
export const SHOTS = {
  'setup-glass': (p) => compose(p, GLASS),
  'glass-new-tab': (p) => compose(p, GLASS),
  'focus-new-tab': (p) => compose(p, QUIET),
  'setup-flat': (p) => compose(p, { ...GLASS, glassEffects: false }),
  'setup-colour': (p) => compose(p, { backgroundId: 'city-dusk', shortcutColor: '#d98a72', shortcutOpacity: 0.75, barOpacity: 0.4 }),
  'setup-teal': (p) => compose(p, { backgroundId: 'still-lake', shortcutColor: '#12706e', shortcutOpacity: 0.8 }),
  'setup-widgets': (p) =>
    compose(p, {
      ...GLASS,
      widgetStyle: 'tinted',
      pinned: { left: ['tasks'], right: ['notes'] },
    }),
  'setup-controls': async (p) => {
    await compose(p, GLASS)
    await openSettings(p, 'Style')
    await scrollTo(p, 'Widgets')
  },
  'setup-clean': (p) => compose(p, { backgroundId: 'still-lake', showGameRoom: false, showShortcutAdd: false, showQuote: false }),
  'setup-quiet': (p) => compose(p, QUIET),
  'setup-silent': (p) => compose(p, { ...QUIET, quietShowClock: false }),
  'setup-bookmarks': async (p) => {
    await sampleBookmarks(p)
    await compose(p, {
      pinned: { left: [], right: ['bookmarks'] },
      placements: { bookmarks: { fx: 0.5, fy: 0.5, w: 620, h: 460 } },
      keepClockClear: false,
      showShortcuts: false,
      showSearch: false,
      showQuote: false,
      showClock: false,
      showGreeting: false,
      showDate: false,
    })
  },
  home: async () => {},
  privacy: async () => {},
  'photo-library': async (p) => {
    await openSettings(p, 'Photo')
    await scrollTo(p, 'Mountains')
  },
  'live-scenes': async (p) => {
    await openSettings(p, 'Photo')
    await scrollTo(p, 'Aurora')
    await p.getByText('Aurora', { exact: true }).first().click()
    await settle(p, 1500)
  },
  'daily-photo': async (p) => {
    await openSettings(p, 'Photo')
  },
  'own-photo-video': async (p) => {
    await openSettings(p, 'Photo')
    await scrollTo(p, 'Your own photo')
  },
  themes: async (p) => {
    await openSettings(p, 'Style')
    await p.getByText('Paper', { exact: true }).first().click()
    await settle(p, 1200)
  },
  'widget-looks': async (p) => {
    await openSettings(p, 'Style')
    await p.getByText('Tinted', { exact: true }).first().click()
    await settle(p, 500)
    await p.keyboard.press('Escape')
    await settle(p, 500)
    await addWidgets(p, ['Countdown'])
    const d = new Date(Date.now() + 41 * 864e5).toISOString().slice(0, 10)
    await p.getByPlaceholder('Holiday in Lisbon').fill('Holiday in Lisbon')
    await p.locator('input[type=date]').first().fill(d)
    await settle(p)
  },
  'clock-and-fonts': async (p) => {
    await openSettings(p, 'Style')
    await scrollTo(p, 'Clock')
    await p.getByText('Editorial', { exact: true }).first().click()
    await settle(p, 900)
  },
  'greeting-and-quote': async (p) => {
    await openSettings(p, 'Layout')
    await scrollTo(p, 'On the page')
  },
  'custom-css': async (p) => {
    await openSettings(p, 'More')
    await scrollTo(p, 'Custom CSS')
    await p.locator('textarea').last().fill('#st-root {\n  --st-radius-surface: 28px;\n  --st-accent: #e9b872;\n}')
    await settle(p, 800)
  },
  'tab-title-and-icon': async (p) => {
    await openSettings(p, 'More')
    await p.getByLabel('Title').first().fill('Deep work')
    await p.getByText('Emoji', { exact: true }).first().click()
    await settle(p, 800)
  },
  'layout-and-dock': async (p) => {
    await openSettings(p, 'Layout')
    await p.getByText('Anchored', { exact: true }).first().click()
    await settle(p, 1200)
  },
  profiles: async (p) => {
    await openSettings(p, 'Profiles')
    for (const n of ['Work', 'Study']) {
      await p.getByLabel('Name', { exact: true }).first().fill(n)
      await p.getByRole('button', { name: 'Start fresh' }).click()
      await settle(p, 1500)
    }
  },
  screens: async (p) => {
    await openSettings(p, 'Profiles')
    await scrollTo(p, 'Add a screen')
    await p.getByRole('button', { name: 'Add a screen' }).click()
    await settle(p, 500)
    await p.getByRole('button', { name: 'Add a screen' }).click()
    await settle(p, 800)
  },
  shortcuts: async (p) => {
    await p.getByRole('button', { name: 'Add', exact: true }).first().click()
    await settle(p)
  },
  search: async (p) => {
    await p.getByPlaceholder('Search the web or type a site').click()
    await p.keyboard.type('gm', { delay: 80 })
    await settle(p)
  },
  'command-palette': async (p) => {
    await p.getByRole('button', { name: 'Search and commands' }).click()
    await p.keyboard.type('12 * (3 + 4)')
    await settle(p)
  },
  tasks: async (p) => {
    await dock(p)
      .getByRole('button', { name: /^Tasks/ })
      .first()
      .click()
    for (const t of ['Send the Q4 report', 'Book dentist', 'Review pull requests', 'Plan Saturday hike']) {
      const b = p.getByLabel('Add a task')
      await b.fill(t)
      await b.press('Enter')
    }
    await settle(p)
  },
  'focus-timer': async (p) => {
    await dock(p)
      .getByRole('button', { name: /^Focus/ })
      .first()
      .click()
    await p.getByRole('button', { name: 'Start' }).click()
    await settle(p, 2500)
  },
  breathe: async (p) => {
    await dock(p)
      .getByRole('button', { name: /^Breathe/ })
      .first()
      .click()
    await p.getByRole('button', { name: 'Begin' }).click()
    await settle(p, 3500)
  },
  'quiet-mode': async (p) => {
    await openSettings(p, 'Layout')
    await p.getByText('Quiet', { exact: true }).first().click()
    await settle(p, 600)
    await p.keyboard.press('Escape')
    await settle(p, 1500)
  },
  'hot-corners': async (p) => {
    await openSettings(p, 'Layout')
    await scrollTo(p, 'Hot corners')
  },
  'game-room': async (p) => {
    await p.getByRole('button', { name: 'Game room' }).click()
    await settle(p)
  },
  'daily-sudoku': async (p) => {
    await p.getByRole('button', { name: 'Game room' }).click()
    await settle(p, 500)
    await p.getByText('Daily Sudoku').first().click()
    await settle(p)
  },
  'daily-word': async (p) => {
    await p.getByRole('button', { name: 'Game room' }).click()
    await settle(p, 500)
    await p.getByText('Daily word').first().click()
    await settle(p, 500)
    await p.keyboard.type('crane')
    await p.keyboard.press('Enter')
    await settle(p, 800)
  },
  'backup-and-export': async (p) => {
    await openSettings(p, 'More')
    // the Import and Export buttons live in the panel footer; scroll the tab down so the data controls sit above them
    await p.evaluate(() =>
      document
        .querySelectorAll('*')
        .forEach(
          (e) => e.scrollHeight > e.clientHeight + 40 && getComputedStyle(e).overflowY !== 'visible' && (e.scrollTop = e.scrollHeight),
        ),
    )
    await settle(p, 500)
  },
  sync: async (p) => {
    await openSettings(p, 'More')
    await p.getByRole('button', { name: 'Turn on sync' }).click()
    await settle(p, 2500)
    await p.getByText('Sync across devices', { exact: true }).first().scrollIntoViewIfNeeded()
    await p.evaluate(() =>
      document
        .querySelectorAll('*')
        .forEach(
          (e) => e.scrollHeight > e.clientHeight + 40 && getComputedStyle(e).overflowY !== 'visible' && (e.scrollTop = e.scrollHeight),
        ),
    )
    await settle(p, 500)
  },
  'earlier-versions': async (p) => {
    await openSettings(p, 'Style')
    await p.getByRole('button', { name: 'Earlier versions' }).click()
    await settle(p)
  },
  // widgets added from the picker
  notes: async (p) => {
    await addWidgets(p, ['Notes'])
    await showWidget(p)
    await p
      .locator('textarea')
      .first()
      .fill(
        'Ideas for the autumn newsletter:\n- a short note on slow mornings\n- three books I actually finished\n- call Maya about the venue',
      )
    await settle(p, 1200)
  },
  intention: async (p) => {
    await addWidgets(p, ['Intention'])
    await showWidget(p)
    const i = p.getByPlaceholder('Finish the first draft, slowly')
    await i.fill('Finish the first draft, slowly')
    await i.press('Enter')
    await settle(p)
  },
  gratitude: async (p) => {
    await addWidgets(p, ['Gratitude'])
    await showWidget(p)
    const i = p.getByPlaceholder('A long walk, a good coffee')
    await i.fill('Coffee with Priya before the rain')
    await i.press('Enter')
    await settle(p)
  },
  countdown: async (p) => {
    await addWidgets(p, ['Countdown'])
    await showWidget(p)
    await p.getByPlaceholder('Holiday in Lisbon').fill('Holiday in Lisbon')
    const d = new Date(Date.now() + 41 * 864e5).toISOString().slice(0, 10)
    await p.locator('input[type=date]').first().fill(d)
    await settle(p)
  },
  'world-clocks': async (p) => {
    await addWidgets(p, ['World clocks'])
    await showWidget(p)
  },
  weather: async (p) => {
    await p.getByRole('button', { name: /Kolkata/ }).click()
    await settle(p)
  },
  calendar: async (p) => {
    await addWidgets(p, ['Calendar'])
    await p
      .getByRole('button', { name: /^Calendar/ })
      .last()
      .click()
      .catch(() => {})
    await settle(p)
  },
  todoist: async (p) => {
    await addWidgets(p, ['Todoist'])
    await settle(p)
  },
  'tab-stash': async (p) => {
    await addWidgets(p, ['Tab stash'])
    await settle(p)
  },
  calculator: async (p) => {
    await addWidgets(p, ['Calculator'])
    await settle(p)
  },
  converter: async (p) => {
    await addWidgets(p, ['Converter'])
    await settle(p)
  },
  'password-generator': async (p) => {
    await addWidgets(p, ['Password'])
    await settle(p)
  },
  bookmarks: async (p) => {
    await sampleBookmarks(p)
    await addWidgets(p, ['Bookmarks'])
    await settle(p, 1500)
  },
  'bookmark-groups': async (p) => {
    await sampleBookmarks(p)
    await addWidgets(p, ['Bookmarks'])
    await p.getByRole('button', { name: 'Show as icons' }).click()
    await settle(p, 1500)
  },
  'whats-new-0-2': async (p) => {
    await sampleBookmarks(p)
    await addWidgets(p, ['Bookmarks'])
    await settle(p, 1500)
  },
  'website-icons': async (p) => {
    await visit(p, ['wikipedia.org', 'github.com'])
    for (const host of ['wikipedia.org', 'github.com']) {
      await p.getByRole('button', { name: 'Add a website' }).click()
      const dialog = p.getByRole('dialog', { name: 'Add a website' })
      await dialog.getByLabel('Web address').fill(host)
      await dialog.getByRole('button', { name: 'Add website' }).click()
      await settle(p, 1000)
      await p.getByRole('button', { name: 'Shrink to icon' }).last().click()
      await settle(p, 800)
    }
    await settle(p, 2000)
  },
  'time-tracker': async (p) => {
    await addWidgets(p, ['Time tracker'])
    await settle(p)
  },
  'websites-as-widgets': async (p) => {
    await p.getByRole('button', { name: 'Add a website' }).click()
    await settle(p)
  },
}

/** Shots cropped tightly around the one widget on the page, at 2x. */
const WIDGET_SHOTS = new Set([
  'tasks',
  'focus-timer',
  'breathe',
  'notes',
  'intention',
  'gratitude',
  'countdown',
  'world-clocks',
  'calendar',
  'todoist',
  'tab-stash',
  'calculator',
  'converter',
  'password-generator',
  'bookmarks',
  'bookmark-groups',
  'time-tracker',
])

/** Settings-panel shots show just the panel, sharp, so each guide's picture is its own. Page-effect shots stay full frame. */
const PANEL_SHOTS = new Set([
  'photo-library',
  'daily-photo',
  'own-photo-video',
  'greeting-and-quote',
  'custom-css',
  'tab-title-and-icon',
  'hot-corners',
  'backup-and-export',
  'sync',
  'profiles',
  'screens',
])
const PANEL_CLIP = { x: 1030, y: 0, width: 410, height: 900 }

async function widgetClip(p) {
  const head = await p
    .getByRole('button', { name: /^Move / })
    .first()
    .boundingBox()
  const grip = await p
    .getByRole('button', { name: /^Resize widget/ })
    .first()
    .boundingBox()
  if (!head || !grip) return null
  const pad = 40
  const x0 = Math.max(Math.min(head.x, grip.x) - pad, 0),
    y0 = Math.max(head.y - pad, 0)
  const x1 = Math.min(Math.max(head.x + head.width, grip.x + grip.width) + pad, 1440),
    y1 = Math.min(grip.y + grip.height + pad, 900)
  const width = Math.max(x1 - x0, 440)
  const height = Math.min(Math.max(y1 - y0, width / 1.6), 900)
  const y = Math.min(Math.max((y0 + y1) / 2 - height / 2, 0), 900 - height)
  return { x: Math.min(x0, 1440 - width), y, width, height }
}

const DIMS_FILE = fileURLToPath(new URL('../../web/src/content/shots.json', import.meta.url))
const dims = await readFile(DIMS_FILE, 'utf8').then(JSON.parse, () => ({}))
const jpegSize = (buf) => {
  let i = 2
  while (i < buf.length) {
    if (buf[i] !== 0xff) {
      i++
      continue
    }
    const m = buf[i + 1]
    if (m >= 0xc0 && m <= 0xc3) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)]
    i += 2 + buf.readUInt16BE(i + 2)
  }
}

const want = process.argv.slice(2)
for (const [slug, fn] of Object.entries(SHOTS)) {
  if (want.length && !want.includes(slug)) continue
  try {
    await session(
      async (p) => {
        await fn(p)
        const clip = WIDGET_SHOTS.has(slug) ? await widgetClip(p) : PANEL_SHOTS.has(slug) ? PANEL_CLIP : null
        await p.screenshot(
          clip
            ? { path: join(OUT, `${slug}.jpg`), type: 'jpeg', quality: 82, clip, scale: 'device' }
            : { path: join(OUT, `${slug}.jpg`), type: 'jpeg', quality: 80, scale: 'css' },
        )
      },
      BOOKMARK_SHOTS.has(slug) ? WITH_BOOKMARKS : EXT,
    )
    dims[slug] = jpegSize(await readFile(join(OUT, `${slug}.jpg`)))
    console.log('ok  ', slug, dims[slug].join('x'))
  } catch (e) {
    console.log('FAIL', slug, String(e).split('\n')[0].slice(0, 140))
  }
}

await rm(WITH_BOOKMARKS, { recursive: true, force: true })
await mkdir(new URL('../../web/src/content/', import.meta.url), { recursive: true })
await writeFile(DIMS_FILE, JSON.stringify(Object.fromEntries(Object.entries(dims).sort()), null, 1) + '\n')
