import { useState } from 'react'
import { History } from 'lucide-react'
import { describeSnapshot, parseBackup, snapshotAsBackup, snapshotLabel, type Snapshot } from '@stilltab/core'
import { Button, Dialog, IconButton } from '@stilltab/ui'
import { snapshots } from '@/shared/platform/storage'
import { useToast } from '@/shared/toast/toastStore'
import { currentWorkspace } from '@/state/store'
import { restoreSnapshot } from './workspaceActions'

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`
const detail = (s: Snapshot): string => {
  const d = describeSnapshot(s)
  if (!d) return ''
  const parts = [plural(d.tasks, 'task'), plural(d.shortcuts, 'shortcut')]
  if (d.profiles && d.profiles > 1) parts.push(`${d.profiles} profiles`)
  return ` · ${parts.join(', ')}`
}

/** Automatic safety copies of the workspace; restoring one can itself be undone. */
export function EarlierVersions() {
  const [list, setList] = useState<Snapshot[]>()

  const restore = async (s: Snapshot) => {
    const text = snapshotAsBackup(s)
    const r = text ? parseBackup(text, currentWorkspace()) : undefined
    if (!r?.ok) return useToast.getState().show({ message: 'That version could not be read' })
    const undo = await restoreSnapshot(s, r.workspace)
    if (!undo) return useToast.getState().show({ message: 'Could not restore. Your device storage may be full' })
    setList(undefined)
    useToast.getState().show({ message: 'Earlier version restored', action: { label: 'Undo', run: () => void undo() } })
  }

  return (
    <>
      <IconButton label="Earlier versions" size="sm" onClick={async () => setList(await snapshots.list())}>
        <History size={14} />
      </IconButton>
      <Dialog
        open={!!list}
        onClose={() => setList(undefined)}
        title="Earlier versions"
        footer={
          <Button variant="ghost" onClick={() => setList(undefined)}>
            Close
          </Button>
        }
      >
        {list?.length === 0 ? (
          <p className="text-base text-fg-muted">Nothing yet. Stilltab keeps a few automatic copies as you make changes.</p>
        ) : (
          <ul className="grid gap-1.5">
            {list?.map((s) => (
              <li key={s.at} className="flex items-center justify-between gap-3 text-base text-fg-muted">
                <span className="grid min-w-0">
                  <span className="text-fg">{snapshotLabel(s)}</span>
                  <span className="text-sm text-fg-subtle">
                    {new Date(s.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                    {detail(s)}
                  </span>
                </span>
                <Button size="sm" onClick={() => void restore(s)}>
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Dialog>
    </>
  )
}
