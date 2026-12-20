// Must stay the first import: writes the online demo's starting data before the store reads it.
import '@/features/demo/seedFirst'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/app/index.css'
import { settle } from '@stilltab/core'
import App from '@/app/App'
import { GlobalEffects } from '@/app/GlobalEffects'
import { AppBoundary, StartupFailed } from '@/app/AppBoundary'
import { startStore } from '@/state/store'

const STARTUP_TIMEOUT_MS = 8000

/**
 * Wait for saved data before the first render. If loading fails or hangs, say so
 * on screen (with a way out) rather than leaving a blank page, and never render
 * defaults over data that could not be read.
 */
async function boot() {
  const root = createRoot(document.getElementById('root')!)
  let firstRun = false
  const started = await settle(
    startStore().then((value) => (firstRun = value)),
    STARTUP_TIMEOUT_MS,
  )
  if (started.status !== 'ok') console.error('Stilltab could not load saved data:', started)
  root.render(
    <StrictMode>
      {started.status === 'ok' ? (
        <AppBoundary>
          <GlobalEffects />
          <App firstRun={firstRun} />
        </AppBoundary>
      ) : (
        <StartupFailed
          reason={started.status === 'timeout' ? 'Loading took too long.' : String((started.error as Error)?.message ?? started.error)}
        />
      )}
    </StrictMode>,
  )
}

void boot()
