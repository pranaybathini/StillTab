import { useEffect, useMemo, useState } from 'react'
import { Archive, Search, ShieldCheck } from 'lucide-react'
import { searchStashes } from '@stilltab/core'
import { Button, Switch } from '@stilltab/ui'
import { inIncognito, tabsSupported } from '@/shared/platform/tabs'
import { StashCard } from './StashCard'
import { useStash } from '@/state/stashStore'
import { useStashFlow, type StashOptions } from './useStashFlow'

export function StashWidget() {
  const { state, loaded, saveError, load, rename, removeTab } = useStash()
  const [options, setOptions] = useState<StashOptions>({ includePinned: false, dedupe: true, closeAfter: false })
  const [query, setQuery] = useState('')
  const flow = useStashFlow(options)
  const { phase, notice } = flow
  useEffect(() => void load(), [load])

  const hits = useMemo(() => searchStashes(state, query), [state, query])
  const supported = tabsSupported()
  const busy = phase.kind === 'busy'
  const set = (patch: Partial<StashOptions>) => setOptions((o) => ({ ...o, ...patch }))

  if (!supported) {
    return (
      <p className="px-1 py-3 text-base text-fg-muted">
        Tab stash saves and reopens the tabs of a browser window, so it only works in the Stilltab extension, not on this page.
      </p>
    )
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {inIncognito() ? (
        <p className="rounded-field bg-surface-sunken px-3 py-2 text-sm text-fg-muted">
          Stashing is off in private windows, so private browsing is never written to disk. You can still reopen stashes you saved
          elsewhere.
        </p>
      ) : (
        <>
          <p className="text-sm text-fg-muted">Save this window’s open tabs as a session, then reopen them later.</p>
          <Button variant="primary" icon={<Archive size={16} />} disabled={busy} onClick={() => void flow.begin()}>
            {busy ? 'Working…' : 'Stash this window'}
          </Button>

          {phase.kind === 'explain' && (
            <div role="region" aria-label="Permission needed" className="grid gap-3 rounded-field bg-surface-sunken p-3">
              <p className="flex items-start gap-2 text-sm text-fg-muted">
                <ShieldCheck size={16} aria-hidden className="mt-0.5 shrink-0 text-fg-subtle" />
                <span>
                  To save your tabs, Stilltab needs to read the titles and addresses of the tabs in this window. They are stored only on
                  this device, never sent anywhere. Chrome will ask you to allow it.
                </span>
              </p>
              <div className="flex gap-2">
                <Button variant="primary" size="sm" onClick={() => void flow.allow()}>
                  Continue
                </Button>
                <Button variant="ghost" size="sm" onClick={() => flow.setPhase({ kind: 'idle' })}>
                  Not now
                </Button>
              </div>
            </div>
          )}

          {phase.kind === 'denied' && (
            <div role="alert" className="grid gap-3 rounded-field bg-surface-sunken p-3">
              <p className="text-sm text-fg-muted">
                Permission was not granted, so nothing was read or saved. You can try again whenever you like.
              </p>
              <div className="flex gap-2">
                <Button variant="primary" size="sm" onClick={() => void flow.allow()}>
                  Try again
                </Button>
                <Button variant="ghost" size="sm" onClick={() => flow.setPhase({ kind: 'idle' })}>
                  Dismiss
                </Button>
              </div>
            </div>
          )}

          {phase.kind === 'confirmClose' && (
            <div role="alertdialog" aria-label="Confirm closing tabs" className="grid gap-3 rounded-field bg-surface-sunken p-3">
              <p className="text-sm text-fg">Save and close {phase.count} tabs? You can undo this right after.</p>
              <div className="flex gap-2">
                <Button variant="primary" size="sm" onClick={() => void phase.run()}>
                  Save and close {phase.count}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => flow.setPhase({ kind: 'idle' })}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          <details className="group text-sm text-fg-muted">
            <summary className="cursor-pointer select-none rounded-md py-1 hover:text-fg">Options</summary>
            <div className="grid divide-y divide-line">
              <Switch label="Include pinned tabs" checked={options.includePinned} onChange={(v) => set({ includePinned: v })} />
              <Switch label="Skip duplicate pages" checked={options.dedupe} onChange={(v) => set({ dedupe: v })} />
              <Switch label="Close tabs after saving" checked={options.closeAfter} onChange={(v) => set({ closeAfter: v })} />
            </div>
          </details>
        </>
      )}

      {notice && (
        <div
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className="flex items-start justify-between gap-2 rounded-field bg-surface-sunken px-3 py-2"
        >
          <p className={notice.tone === 'error' ? 'text-sm text-danger' : 'text-sm text-fg-muted'}>{notice.text}</p>
          <div className="flex shrink-0 gap-1">
            {notice.undo && (
              <Button variant="ghost" size="sm" onClick={() => void notice.undo!.run()}>
                {notice.undo.label}
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => flow.setNotice(null)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}
      {saveError && !notice && (
        <p role="alert" className="text-sm text-danger">
          Could not save your change: extension storage is full.
        </p>
      )}

      {loaded && state.sessions.length > 0 && (
        <label className="flex h-9 items-center gap-2 rounded-field bg-surface-sunken px-3 focus-within:bg-surface-hover">
          <Search size={15} aria-hidden className="shrink-0 text-fg-subtle" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stashes"
            aria-label="Search stashes"
            className="h-full w-full bg-transparent text-base text-fg placeholder:text-fg-subtle outline-none"
          />
        </label>
      )}

      {loaded && state.sessions.length === 0 ? (
        <div className="grid gap-1 px-1 py-3 text-center">
          <p className="text-base text-fg">No stashes yet.</p>
          <p className="text-sm text-fg-subtle">Save this window’s tabs now and pick them up later. No limit, no account.</p>
        </div>
      ) : hits.length === 0 ? (
        <p className="px-1 py-3 text-center text-sm text-fg-subtle">No stash matches “{query}”.</p>
      ) : (
        <ul aria-label="Stashes" className="grid grid-cols-[minmax(0,1fr)] max-h-[28rem] gap-2 overflow-y-auto">
          {hits.map(({ stash, tabs }) => (
            <StashCard
              key={stash.id}
              stash={stash}
              visible={tabs}
              searching={query.trim().length > 0}
              onRestore={(t, target) => void flow.restore(t, target)}
              onRename={(n) => void rename(stash.id, n)}
              onDelete={() => void flow.deleteStash(stash)}
              onRemoveTab={(i) => void removeTab(stash.id, i)}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
