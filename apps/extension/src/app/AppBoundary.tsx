import { Component, useEffect, useState, type ReactNode } from 'react'
import { Button } from '@stilltab/ui'
import { snapshotLabel, type Snapshot } from '@stilltab/core'
import { clearAllLocalData, recoveryOptions, restoreStoredVersion } from '@/shared/platform/storage'
import { loadProfiles, restoreProfiles } from '@/shared/platform/profilesStorage'

/** "Reset saved data" never erases on the first click: it says what goes, then asks. */
function ResetWithConfirm() {
  const [asking, setAsking] = useState(false)
  if (!asking)
    return (
      <Button variant="ghost" onClick={() => setAsking(true)}>
        Reset saved data
      </Button>
    )
  return (
    <div className="grid w-full gap-3">
      <p className="text-sm text-fg-muted">
        This permanently erases your saved data and every earlier version on this device. It cannot be undone.
      </p>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={() => setAsking(false)}>
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={async () => {
            await clearAllLocalData()
            window.location.reload()
          }}
        >
          Erase everything
        </Button>
      </div>
    </div>
  )
}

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
            <ResetWithConfirm />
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
  const [options, setOptions] = useState<{ raw: string | null; versions: Snapshot[] }>({ raw: null, versions: [] })
  const [restoreFailed, setRestoreFailed] = useState(false)
  useEffect(() => {
    void recoveryOptions().then(setOptions, () => undefined)
  }, [])

  const download = () => {
    const url = URL.createObjectURL(new Blob([options.raw ?? ''], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'stilltab-saved-data.json' })
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="grid h-full place-items-center p-6">
      <div className="st-surface st-surface-solid grid max-w-md gap-4 p-6">
        <h1 className="font-display text-lg text-fg">Couldn’t load your saved data</h1>
        <p className="text-base text-fg-muted">
          Your data has not been changed. Try again first. If it keeps happening, restore an earlier version or download what is saved
          before you reset anything.
        </p>
        <pre className="st-scroll max-h-32 overflow-auto rounded-[10px] bg-surface-sunken p-3 text-xs whitespace-pre-wrap text-fg-subtle">
          {reason}
        </pre>
        {options.versions.length > 0 && (
          <ul className="grid gap-1.5" aria-label="Earlier versions">
            {options.versions.map((v) => (
              <li key={v.at} className="flex items-center justify-between gap-3 text-sm text-fg-muted">
                <span>
                  {snapshotLabel(v)}, {new Date(v.at).toLocaleString()}
                </span>
                <Button
                  variant="ghost"
                  onClick={async () => {
                    // Other profiles that the version kept come back first, then the workspace itself.
                    if (v.profiles) await loadProfiles()
                    if ((!v.profiles || (await restoreProfiles(v.profiles))) && (await restoreStoredVersion(v))) window.location.reload()
                    else setRestoreFailed(true)
                  }}
                >
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        )}
        {restoreFailed && <p className="text-sm text-fg-muted">Couldn’t restore that version. Try another, or download your data.</p>}
        <div className="flex flex-wrap justify-end gap-2">
          {options.raw && (
            <Button variant="ghost" onClick={download}>
              Download my data
            </Button>
          )}
          <ResetWithConfirm />
          <Button variant="primary" onClick={() => window.location.reload()}>
            Try again
          </Button>
        </div>
      </div>
    </main>
  )
}
