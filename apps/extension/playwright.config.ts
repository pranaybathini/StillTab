import { defineConfig } from '@playwright/test'

/**
 * UI regression tests, run against the extension's web build (the same app as the new tab, served by Vite).
 * They use the installed Google Chrome so no browser download is needed. `npm run test:e2e -w @stilltab/extension`.
 */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5199',
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    // The weather tests expect the default city of this zone (Kolkata). Pinned so the result does not depend on the machine's
    // zone: CI runs in UTC, which has no default city.
    timezoneId: 'Asia/Calcutta',
    trace: 'retain-on-failure',
  },
  webServer: { command: 'npm run dev:web', url: 'http://localhost:5199', reuseExistingServer: true, timeout: 60_000 },
})
