import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** The dev-only service-worker cleanup script in index.html: dropped from the demo, whose CSP has no inline scripts. */
const stripDevScript = (): Plugin => ({
  name: 'stilltab-strip-dev-script',
  transformIndexHtml: (html) =>
    html.replace(/<script>[\s\S]*?<\/script>\s*/, '').replace('<title>New Tab</title>', '<title>Try Stilltab</title>'),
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
