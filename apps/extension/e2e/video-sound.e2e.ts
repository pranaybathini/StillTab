import { expect, type Page } from '@playwright/test'
import { test } from './test'

type Call = { kind: 'play' | 'pause'; src: string }
declare global {
  interface Window {
    __calls: Call[]
    __block: boolean
  }
}

/** Records every media play and pause, and can refuse a play the way a browser does before the first touch. */
const spy = async (page: Page, state: { backgroundId: string; backgroundSound?: boolean }, blocked = false) => {
  await page.route(/open-meteo\.com|api-bdc\.io/, (r) => r.abort())
  await page.addInitScript(
    ([s, block]) => {
      window.__calls = []
      window.__block = block as boolean
      const play = HTMLMediaElement.prototype.play
      const pause = HTMLMediaElement.prototype.pause
      HTMLMediaElement.prototype.play = function () {
        if (window.__block && !this.muted && this.src.endsWith('.mp3')) {
          return Promise.reject(new DOMException('blocked', 'NotAllowedError'))
        }
        window.__calls.push({ kind: 'play', src: this.src })
        return play.call(this)
      }
      HTMLMediaElement.prototype.pause = function () {
        window.__calls.push({ kind: 'pause', src: this.src })
        return pause.call(this)
      }
      localStorage.setItem('stilltab:workspace', JSON.stringify({ state: s, version: 3 }))
    },
    [state, blocked] as const,
  )
  await page.goto('/')
}
const sound = (page: Page) =>
  page.evaluate(() => window.__calls.filter((c) => c.src.includes('/sounds/') || c.src.includes('/backgrounds/video/')))
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('stilltab:workspace')!).state.backgroundSound)

test('a video background is silent until sound is turned on, then it can be muted again', async ({ page }) => {
  await spy(page, { backgroundId: 'beach-waves' })
  const on = page.getByRole('button', { name: 'Play background sound' })
  await expect(on).toBeVisible()
  await expect(on).toHaveAttribute('aria-pressed', 'false')
  expect(await sound(page)).toEqual([])

  await on.click()
  const off = page.getByRole('button', { name: 'Mute background sound' })
  await expect(off).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(async () => (await sound(page)).some((c) => c.kind === 'play' && c.src.endsWith('/sounds/ocean.mp3'))).toBe(true)
  await expect.poll(() => stored(page)).toBe(true)

  await off.click()
  await expect.poll(async () => (await sound(page)).some((c) => c.kind === 'pause' && c.src.endsWith('/sounds/ocean.mp3'))).toBe(true)
  await expect(page.getByRole('button', { name: 'Play background sound' })).toBeVisible()
  await expect.poll(() => stored(page)).toBe(false)
})

test('each built-in clip plays its own sound', async ({ page }) => {
  await spy(page, { backgroundId: 'misty-forest', backgroundSound: true })
  await expect
    .poll(async () => (await sound(page)).some((c) => c.kind === 'play' && c.src.endsWith('/backgrounds/video/misty-forest.mp3')))
    .toBe(true)
  expect((await sound(page)).some((c) => c.src.endsWith('/sounds/ocean.mp3'))).toBe(false) // not the beach's waves
})

test('sound left on is not lost when the browser blocks it at load: it starts on the first touch', async ({ page }) => {
  await spy(page, { backgroundId: 'beach-waves', backgroundSound: true }, true)
  await page.waitForTimeout(800)
  expect((await sound(page)).filter((c) => c.kind === 'play')).toEqual([]) // refused, and the page carries on
  await expect(page.getByRole('button', { name: 'Mute background sound' })).toBeVisible()
  await page.evaluate(() => (window.__block = false))
  await page.mouse.click(300, 300) // the first touch
  await expect.poll(async () => (await sound(page)).some((c) => c.kind === 'play' && c.src.endsWith('/sounds/ocean.mp3'))).toBe(true)
})

test('photo backgrounds have no sound control', async ({ page }) => {
  await spy(page, { backgroundId: 'milky-arch' })
  await expect(page.getByRole('navigation', { name: 'Dock' })).toBeVisible()
  await expect(page.getByRole('button', { name: /background sound/ })).toHaveCount(0)
})
