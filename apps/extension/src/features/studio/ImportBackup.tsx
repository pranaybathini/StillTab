import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { parseBackup, type BackupResult } from '@stilltab/core'
import { Button, Dialog } from '@stilltab/ui'
import { snapshots } from '@/shared/platform/storage'
import { useToast } from '@/shared/toast/toastStore'
import { currentWorkspace, useWorkspace } from '@/state/store'
import { useStash } from '@/state/stashStore'
import { useArcade } from '@/state/arcadeStore'

/** Pick a backup file, preview what it holds, and only then replace the workspace (with undo). */
export function ImportBackup() {
  const input = useRef<HTMLInputElement>(null)
  const [result, setResult] = useState<BackupResult>()
  const replace = useWorkspace((s) => s.replaceWorkspace)

  const onFile = async (file?: File) => {
    if (!file) return
    setResult(parseBackup(await file.text(), currentWorkspace()))
    if (input.current) input.current.value = '' // allow choosing the same file again
  }

  const apply = async () => {
    if (!result?.ok) return
    if (!(await snapshots.capture({ reason: 'import' })))
      return useToast.getState().show({ message: 'Could not save a safety copy first. Nothing was changed' })
    const before = currentWorkspace()
    // Stashes are only replaced when the file carries them; a backup without any leaves yours alone.
    const stashes = useStash.getState()
    await stashes.load()
    const stashBefore = stashes.state
    // Game progress is the same: only replaced when the file carries it.
    const arcadeBefore = useArcade.getState().state
    replace(result.workspace)
    if (result.stash) await stashes.replaceAll(result.stash)
    if (result.arcade) useArcade.getState().replace(result.arcade)
    setResult(undefined)
    useToast.getState().show({
      message: 'Backup restored',
      action: {
        label: 'Undo',
        run: () => {
          replace(before)
          if (result.stash) void useStash.getState().replaceAll(stashBefore)
          if (result.arcade) useArcade.getState().replace(arcadeBefore)
        },
      },
    })
  }

  const ok = result?.ok ? result : undefined
  return (
    <>
      <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
      <Button variant="ghost" size="sm" icon={<Upload size={14} />} onClick={() => input.current?.click()}>
        Import
      </Button>

      <Dialog
        open={!!result}
        onClose={() => setResult(undefined)}
        title={ok ? 'Restore this backup?' : "Can't import this file"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setResult(undefined)}>
              Cancel
            </Button>
            {ok && (
              <Button variant="primary" onClick={apply}>
                Replace my workspace
              </Button>
            )}
          </>
        }
      >
        {result && !result.ok && <p className="text-base text-fg-muted">{result.error.message}</p>}
        {ok && (
          <div className="grid gap-3 text-base text-fg-muted">
            <p>
              {ok.preview.exportedAt ? `Exported ${new Date(ok.preview.exportedAt).toLocaleString()}. ` : ''}
              This replaces what you have now.
            </p>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-fg-subtle">
                  <th className="font-normal">&nbsp;</th>
                  <th className="font-normal">In backup</th>
                  <th className="font-normal">Now</th>
                </tr>
              </thead>
              <tbody>
                {ok.preview.sections.map((s) => (
                  <tr key={s.label}>
                    <td className="py-0.5">{s.label}</td>
                    <td className="text-fg">{s.incoming}</td>
                    <td>{s.current}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {ok.preview.warnings.map((w) => (
              <p key={w} className="text-sm text-danger">
                {w}
              </p>
            ))}
            {ok.stash && (
              <p>
                Includes {ok.stash.sessions.length} stashed {ok.stash.sessions.length === 1 ? 'session' : 'sessions'}, which replace your
                current ones.
              </p>
            )}
            <p className="text-sm text-fg-subtle">Your custom background photo is not part of a backup.</p>
          </div>
        )}
      </Dialog>
    </>
  )
}
