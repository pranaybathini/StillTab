import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const DEMO_TITLE = 'Try Stilltab: a calm new tab for Chrome, in your browser'
const DEMO_DESCRIPTION =
  'Add a task, change the weather city, switch screens and profiles. No install, no account. Then add Stilltab to Chrome for free.'
const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://stilltab.pranaybathini.com').replace(/\/$/, '')
/** Link-preview tags for the demo page (the title and picture a shared link shows). */
const demoMeta = [
  `<meta name="description" content="${DEMO_DESCRIPTION}" />`,
  `<meta property="og:type" content="website" />`,
  `<meta property="og:site_name" content="Stilltab" />`,
  `<meta property="og:title" content="${DEMO_TITLE}" />`,
  `<meta property="og:description" content="${DEMO_DESCRIPTION}" />`,
  `<meta property="og:url" content="${SITE}/try" />`,
  `<meta property="og:image" content="${SITE}/shots/hero.jpg" />`,
  `<meta name="twitter:card" content="summary_large_image" />`,
  `<meta name="twitter:title" content="${DEMO_TITLE}" />`,
  `<meta name="twitter:description" content="${DEMO_DESCRIPTION}" />`,
  `<meta name="twitter:image" content="${SITE}/shots/hero.jpg" />`,
  `<link rel="canonical" href="${SITE}/try" />`,
]
  .map((t) => `    ${t}`)
  .join('\n')

/** The dev-only service-worker cleanup script in index.html: dropped from the demo, whose CSP has no inline scripts. */
const stripDevScript = (): Plugin => ({
  name: 'stilltab-strip-dev-script',
  transformIndexHtml: (html) =>
    html.replace(/<script>[\s\S]*?<\/script>\s*/, '').replace('<title>New Tab</title>', `<title>${DEMO_TITLE}</title>\n${demoMeta}`),
})

// base './' keeps asset URLs relative so the build can be loaded
// from a chrome-extension:// origin later without changes.
//
// `--mode demo` builds the online demo for the website: served at /try/ from apps/web/public/try
// (see apps/web/next.config.ts), with a bar inviting the visitor to install the real thing.
export default defineConfig(({ mode }) => {
  const demo = mode === 'demo'
  return {
    base: demo ? '/try/' : './',
    plugins: [react(), tailwindcss(), ...(demo ? [stripDevScript()] : [])],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    define: demo ? { 'import.meta.env.VITE_STORE_URL': JSON.stringify(process.env.NEXT_PUBLIC_CWS_URL ?? '') } : {},
    // A fixed port of its own: browsers keep service workers and cached files per address, so a port that
    // once served another app can poison this one. strictPort fails loudly instead of silently moving.
    server: { port: 5199, strictPort: true },
    build: {
      target: 'es2022',
      sourcemap: false,
      ...(demo ? { outDir: fileURLToPath(new URL('../web/public/try', import.meta.url)), emptyOutDir: true } : {}),
    },
  }
})
