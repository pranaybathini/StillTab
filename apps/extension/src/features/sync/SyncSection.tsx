import { useState, type ReactNode } from 'react'
import { Cloud, RefreshCw } from 'lucide-react'
import { SECTION_LABELS, type InitialMode, type PauseReason, type RemoteSummary } from '@stilltab/core'
import { Button, Dialog } from '@stilltab/ui'
import { probeSync, syncNow, turnOffSync, turnOnSync } from './syncEngine'
import { PAUSE_COPY, WHAT_IS_NOT_SYNCED, WHAT_IS_SYNCED } from './syncCopy'
import { useSyncStatus } from './syncStatus'

const when = (t: number) => new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })

const CHOICES: { mode: InitialMode; title: string; body: string }[] = [
  { mode: 'this', title: "Use this device's settings", body: 'Replaces the synced copy with what you have here.' },
  {
    mode: 'synced',
    title: 'Use the synced settings',
    body: 'Replaces the settings here with the synced copy. An earlier version is kept so you can undo.',
  },
  { mode: 'merge', title: 'Combine', body: 'Keeps shortcuts from both. Everything else comes from the synced copy.' },
]

function Block({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-3 border-t border-line py-5 first:border-0 first:pt-1">
      <div>
        <h3 className="text-base font-semibold text-fg">{title}</h3>
        {hint && <p className="text-sm text-fg-subtle">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

/** More > Sync: opt-in, off by default. Everything it shows comes from the sync engine's status. */
export function SyncSection() {
  const s = useSyncStatus()
  const [remote, setRemote] = useState<RemoteSummary>()
  const [startReason, setStartReason] = useState<PauseReason>()
  const [busy, setBusy] = useState(false)
  const [confirmStop, setConfirmStop] = useState(false)
  const on = s.phase !== 'off'

  const begin = async () => {
    setBusy(true)
    setStartReason(undefined)
    const p = await probeSync()
    if (p.kind === 'paused') setStartReason(p.reason)
    else if (p.summary.sections.length === 0) await turnOnSync('this')
    else setRemote(p.summary)
    setBusy(false)
  }
  const choose = async (mode: InitialMode) => {
    setRemote(undefined)
    setBusy(true)
    await turnOnSync(mode)
    setBusy(false)
  }
  const stop = async () => {
    setBusy(true)
    if (await turnOffSync()) setConfirmStop(false)
    setBusy(false)
  }

  const status =
    s.phase === 'paused' && s.reason
      ? { label: 'Paused', detail: PAUSE_COPY[s.reason] }
      : s.phase === 'syncing'
        ? { label: 'Syncing…', detail: '' }
        : s.phase === 'ok'
          ? { label: 'Up to date', detail: s.lastSyncedAt ? `Last synced ${when(s.lastSyncedAt)}` : '' }
          : { label: 'Off', detail: '' }
  const blocked = startReason ?? (s.phase === 'off' ? s.reason : undefined)

  return (
    <Block
      title="Sync across devices"
      hint="Off by default. Uses your Chrome profile's own sync. Stilltab has no account and no server of its own."
    >
      {!s.available ? (
        <p className="text-sm text-fg-muted">Sync works in the Stilltab extension for Chrome. This page cannot reach browser sync.</p>
      ) : (
        <>
          <div className="flex items-center gap-2" role="status" aria-live="polite">
            <Cloud size={16} className="shrink-0 text-fg-subtle" aria-hidden />
            <div className="min-w-0">
              <p className="text-base text-fg">{status.label}</p>
              {status.detail && <p className="text-sm text-fg-subtle">{status.detail}</p>}
            </div>
          </div>
          {s.remoteDeleted && !on && (
            <p className="text-sm text-fg-muted">
              The synced copy was deleted from another device, so syncing was turned off here. Your settings on this device are unchanged.
            </p>
          )}
          {blocked && !on && <p className="text-sm text-fg-muted">{PAUSE_COPY[blocked]}</p>}
          {on && s.notSynced.length > 0 && (
            <p className="text-sm text-fg-muted">
              Not synced, because Chrome sync is full: {s.notSynced.map((n) => SECTION_LABELS[n.id].toLowerCase()).join(', ')}. The rest is
              syncing.
            </p>
          )}
          {!on ? (
            <Button variant="primary" icon={<Cloud size={14} />} disabled={busy} onClick={() => void begin()}>
              Turn on sync
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button icon={<RefreshCw size={14} />} disabled={busy || s.phase === 'syncing'} onClick={() => void syncNow()}>
                Sync now
              </Button>
              <Button variant="ghost" disabled={busy} onClick={() => setConfirmStop(true)}>
                Stop syncing and delete synced copy
              </Button>
            </div>
          )}
        </>
      )}
      <details className="text-sm text-fg-muted">
        <summary className="cursor-pointer text-fg">What is and is not synced</summary>
        <p className="mt-2 font-medium text-fg">Synced</p>
        <ul className="ml-4 list-disc">
          {WHAT_IS_SYNCED.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="mt-2 font-medium text-fg">Never synced</p>
        <ul className="ml-4 list-disc">
          {WHAT_IS_NOT_SYNCED.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="mt-2">
          Sync only works while you are signed in to Chrome with sync turned on. Otherwise changes stay on this device until you are. If two
          devices change the same thing, the most recent change wins.
        </p>
      </details>

      <Dialog
        open={!!remote}
        onClose={() => setRemote(undefined)}
        title="Settings are already synced"
        footer={
          <Button variant="ghost" onClick={() => setRemote(undefined)}>
            Cancel
          </Button>
        }
      >
        <p className="mb-3 text-base text-fg-muted">
          Another device has already synced{remote?.updatedAt ? ` (last change ${when(remote.updatedAt)})` : ''}. How should this device
          start?
        </p>
        <div className="grid gap-2">
          {CHOICES.map((c) => (
            <button
              key={c.mode}
              type="button"
              onClick={() => void choose(c.mode)}
              className="rounded-field bg-surface-sunken p-3 text-left hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <span className="block text-base text-fg">{c.title}</span>
              <span className="block text-sm text-fg-subtle">{c.body}</span>
            </button>
          ))}
        </div>
      </Dialog>
      <Dialog
        open={confirmStop}
        onClose={() => setConfirmStop(false)}
        title="Stop syncing?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmStop(false)}>
              Cancel
            </Button>
            <Button variant="primary" disabled={busy} onClick={() => void stop()}>
              Stop and delete
            </Button>
          </>
        }
      >
        <p className="text-base text-fg-muted">
          This removes the synced copy from your Chrome account. Settings on your devices stay as they are. Other devices will notice and
          stop syncing.
        </p>
        {s.phase === 'paused' && s.reason === 'unavailable' && (
          <p className="mt-2 text-sm text-fg-subtle">Sync is not reachable now, so deleting may fail. Try again when you are online.</p>
        )}
      </Dialog>
    </Block>
  )
}
