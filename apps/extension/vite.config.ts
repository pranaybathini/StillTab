import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' keeps asset URLs relative so the build can be loaded
// from a chrome-extension:// origin later without changes.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // A fixed port of its own: browsers keep service workers and cached files per address, so a port that
  // once served another app can poison this one. strictPort fails loudly instead of silently moving.
  server: { port: 5199, strictPort: true },
  build: { target: 'es2022', sourcemap: false },
})
