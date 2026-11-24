import { useState } from 'react'
import { Bell } from 'lucide-react'
import { MAX_NOTIFY_MESSAGE, type NotifyPrefs } from '@stilltab/core'
import { Button, Switch, TextField } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { Block } from './Block'
import { sendTestNotification, type TestOutcome } from './testNotification'

const STATUS: Record<TestOutcome | 'asking', string> = {
  asking: 'Waiting for Chrome to ask for permission…',
  sent: 'Sent. Look for it near the top of your screen.',
  blocked: 'Notifications are off. Allow them when Chrome asks, or in Chrome settings for this extension.',
  unsupported: 'Notifications are not available in this browser.',
}

export function NotificationsSection() {
  const prefs = useWorkspace((s) => s.notifyPrefs)
  const set = useWorkspace((s) => s.set)
  const notifyAsked = useWorkspace((s) => s.notifyAsked)
  const [status, setStatus] = useState<TestOutcome | 'asking' | null>(null)
  const patch = (p: Partial<NotifyPrefs>) => set('notifyPrefs', { ...prefs, ...p })

  // Straight from the click, so Chrome accepts the permission prompt.
  const test = () => {
    setStatus('asking')
    void sendTestNotification(prefs).then((r) => {
      setStatus(r)
      if (!notifyAsked) set('notifyAsked', true)
    })
  }

  return (
    <Block title="Notifications" hint="Only used when a timer ends with this tab closed. Chrome asks permission the first time.">
      <div>
        <Switch label="Focus session finished" checked={prefs.focusDone} onChange={(v) => patch({ focusDone: v })} />
        <TextField
          aria-label="Focus finished message"
          placeholder="Nice work. Take a breather."
          maxLength={MAX_NOTIFY_MESSAGE}
          value={prefs.focusMessage}
          disabled={!prefs.focusDone}
          onChange={(e) => patch({ focusMessage: e.target.value })}
        />
      </div>
      <div>
        <Switch label="Break finished" checked={prefs.breakDone} onChange={(v) => patch({ breakDone: v })} />
        <TextField
          aria-label="Break finished message"
          placeholder="Ready for the next focus session?"
          maxLength={MAX_NOTIFY_MESSAGE}
          value={prefs.breakMessage}
          disabled={!prefs.breakDone}
          onChange={(e) => patch({ breakMessage: e.target.value })}
        />
      </div>
      <div className="flex items-center gap-3">
        <Button size="sm" icon={<Bell size={14} />} onClick={test}>
          Send a test notification
        </Button>
        {status && (
          <p role="status" className="text-xs text-fg-subtle">
            {STATUS[status]}
          </p>
        )}
      </div>
    </Block>
  )
}
