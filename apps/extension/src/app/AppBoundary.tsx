import { Component, type ReactNode } from 'react'
import { Button } from '@stilltab/ui'
import { clearAllLocalData } from '@/shared/platform/storage'

/**
 * The last line of defence: if rendering fails anywhere, show what happened
 * and a way out, instead of a blank page. Widgets have their own boundary.
 */
export class AppBoundary extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {}

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error('Stilltab crashed while rendering:', error)
  }

  private reset = async () => {
    await clearAllLocalData()
    window.location.reload()
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <main className="grid h-full place-items-center p-6">
        <div className="st-surface st-surface-solid grid max-w-md gap-4 p-6">
          <h1 className="font-display text-lg text-fg">Something went wrong</h1>
          <p className="text-base text-fg-muted">
            The page hit an error. Your data is still on this device. Try again first; if it keeps happening, resetting clears saved data
            and starts fresh.
          </p>
          <pre className="st-scroll max-h-32 overflow-auto rounded-[10px] bg-surface-sunken p-3 text-xs whitespace-pre-wrap text-fg-subtle">
            {error.message}
          </pre>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={this.reset}>
              Reset saved data
            </Button>
            <Button variant="primary" onClick={() => window.location.reload()}>
              Try again
            </Button>
          </div>
        </div>
      </main>
    )
  }
}

/** Shown when saved data could not be loaded at startup. Nothing is written until the user chooses. */
export function StartupFailed({ reason }: { reason: string }) {
  return (
    <main className="grid h-full place-items-center p-6">
      <div className="st-surface st-surface-solid grid max-w-md gap-4 p-6">
        <h1 className="font-display text-lg text-fg">Couldn’t load your saved data</h1>
        <p className="text-base text-fg-muted">
          Your data has not been changed. Try again first; if it keeps happening, resetting clears saved data and starts fresh.
        </p>
        <pre className="st-scroll max-h-32 overflow-auto rounded-[10px] bg-surface-sunken p-3 text-xs whitespace-pre-wrap text-fg-subtle">
          {reason}
        </pre>
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            onClick={async () => {
              await clearAllLocalData()
              window.location.reload()
            }}
          >
            Reset saved data
          </Button>
          <Button variant="primary" onClick={() => window.location.reload()}>
            Try again
          </Button>
        </div>
      </div>
    </main>
  )
}
