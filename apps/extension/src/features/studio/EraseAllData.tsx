import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button, Dialog, IconButton, TextField } from '@stilltab/ui'
import { clearAllLocalData } from '@/shared/platform/storage'

const WORD = 'erase'

/** Wipes every `stilltab:` key, secrets, caches, snapshots and the custom photo/video: the crash screen's reset, behind a typed confirmation. */
export function EraseAllData({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const toggle = (v: boolean) => {
    setOpen(v)
    setTyped('')
    onOpenChange?.(v)
  }
  const ready = typed.trim().toLowerCase() === WORD

  return (
    <>
      <IconButton label="Erase all data on this device" size="sm" onClick={() => toggle(true)}>
        <Trash2 size={14} />
      </IconButton>
      <Dialog
        open={open}
        onClose={() => toggle(false)}
        title="Erase all data on this device?"
        footer={
          <>
            <Button variant="ghost" onClick={() => toggle(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!ready || busy}
              onClick={async () => {
                setBusy(true)
                await clearAllLocalData()
                window.location.reload()
              }}
            >
              {busy ? 'Erasing…' : 'Erase everything'}
            </Button>
          </>
        }
      >
        <div className="grid gap-3 text-base text-fg-muted">
          <p>
            This deletes everything Stilltab stores here: every profile, tasks, notes, shortcuts, settings, your custom photo or video,
            saved Calendar and Todoist connections, cached data and all Earlier versions. It cannot be undone.
          </p>
          <p>If you only want a clean workspace you can undo, use Reset instead. Export a backup first if you might want anything back.</p>
          <TextField
            label={`Type "${WORD}" to confirm`}
            value={typed}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => setTyped(e.target.value)}
          />
        </div>
      </Dialog>
    </>
  )
}
