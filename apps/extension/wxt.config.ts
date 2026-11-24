import { defineConfig } from 'wxt'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  vite: () => ({ plugins: [tailwindcss()] }),
  manifest: {
    name: 'Stilltab',
    description: 'A calm new tab with a beautiful photo, focus tools and gentle widgets.',
    // Only what the app needs today. Add optional permissions at the point of use (PRD §14).
    icons: { 16: '/icon/16.png', 32: '/icon/32.png', 48: '/icon/48.png', 128: '/icon/128.png' },
    permissions: ['storage', 'favicon', 'search', 'alarms'],
    // notifications: asked the first time a timer is started. geolocation: only if the user taps "Use my location" in Weather (PRD §14).
    // tabs: asked the first time the user taps "Stash this window" (titles and URLs of open tabs; stored on this device only).
    // 'geolocation' is valid in MV3 but missing from WXT's permission union.
    optional_permissions: ['notifications', 'geolocation', 'tabs', 'bookmarks', 'topSites'] as 'notifications'[],
    // Integration widgets (Calendar, Todoist). Only these named hosts can ever be granted: no wildcard over the web.
    // Each origin is requested one at a time, from a click, when the user connects, and handed back on disconnect.
    // Keep in step with FEED_HOSTS in packages/core/src/feedUrl.ts (a test checks it).
    // A calendar on any other host cannot be added: Chrome only grants origins that fall inside these patterns.
    optional_host_permissions: [
      'https://api.todoist.com/*',
      'https://calendar.google.com/*',
      'https://outlook.office365.com/*',
      'https://outlook.live.com/*',
      'https://*.icloud.com/*',
      'https://calendar.proton.me/*',
    ],
    // Belt and braces for the user's custom CSS: nothing may load images or fonts from the network.
    // (script-src is restated because setting this key replaces WXT's default policy.)
    content_security_policy: {
      extension_pages:
        "script-src 'self'; object-src 'self'; img-src 'self' data: blob: chrome-extension:; media-src 'self' blob:; font-src 'self'",
    },
  },
})
