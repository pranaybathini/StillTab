import { useState } from 'react'
import { Check, LoaderCircle, Plus, RefreshCw } from 'lucide-react'
import { Button, cn, IconButton } from '@stilltab/ui'
import { isOverdue, TODOIST_ORIGIN } from '@stilltab/core'
import { ConnectPanel, disconnect } from '@/features/widgets/connect/ConnectPanel'
import { useSecret } from '@/features/widgets/connect/useSecret'
import { requestOrigin } from '@/shared/platform/network'
import { todoistSource, useTodoist } from './useTodoist'

const PRIORITY_DOT: Record<number, string> = { 4: 'bg-danger', 3: 'bg-accent', 2: 'bg-fg-subtle' }

function Tasks({ token, onDisconnect }: { token: string; onDisconnect: () => void }) {
  const t = useTodoist(token)
  const [draft, setDraft] = useState('')

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          const v = draft.trim()
          if (v && (await t.add(v))) setDraft('')
        }}
        className="flex h-10 items-center gap-2 rounded-field bg-surface-sunken px-3 focus-within:bg-surface-hover"
      >
        <Plus size={16} className="shrink-0 text-fg-subtle" aria-hidden />
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add to Todoist for today"
          aria-label="Add a Todoist task for today"
          className="h-full w-full bg-transparent text-base text-fg placeholder:text-fg-subtle outline-none focus-visible:outline-none"
        />
      </form>

      {t.needsPermission && (
        <div className="grid gap-2 rounded-field bg-surface-sunken p-3">
          <p className="text-sm text-fg">Stilltab no longer has access to Todoist.</p>
          <Button
            size="sm"
            variant="primary"
            className="justify-self-start"
            onClick={async () => (await requestOrigin(TODOIST_ORIGIN)) && void t.refresh()}
          >
            Allow access
          </Button>
        </div>
      )}
      {t.error && (
        <p role="alert" className="text-sm text-danger">
          {t.error}
        </p>
      )}
      {!t.tasks && !t.error && !t.needsPermission && (
        <p className="flex items-center gap-2 py-4 text-base text-fg-muted">
          <LoaderCircle size={16} className="animate-spin" /> Loading from Todoist…
        </p>
      )}
      {t.tasks?.length === 0 && (
        <div className="grid gap-1 px-1 py-3 text-center">
          <p className="text-base text-fg">Nothing due today.</p>
          <p className="text-sm text-fg-subtle">Overdue and today’s tasks show up here.</p>
        </div>
      )}
      {t.tasks && t.tasks.length > 0 && (
        <ul className="grid max-h-72 overflow-y-auto">
          {t.tasks.map((task) => {
            const late = isOverdue(task, t.today)
            return (
              <li key={task.id} className="group flex min-h-9 items-center gap-2.5 py-1">
                <button
                  type="button"
                  aria-label={`Complete ${task.title}`}
                  onClick={() => void t.complete(task.id)}
                  className="grid size-5 shrink-0 place-items-center rounded-full border border-line-strong text-transparent transition-colors hover:border-accent hover:text-accent"
                >
                  <Check size={12} strokeWidth={2.5} />
                </button>
                <span className="min-w-0 flex-1 truncate text-base text-fg" title={task.title}>
                  {task.title}
                </span>
                {late && <span className="shrink-0 text-xs text-danger">Overdue</span>}
                {task.priority > 1 && (
                  <span
                    aria-label={`Priority ${5 - task.priority}`}
                    className={cn('size-1.5 shrink-0 rounded-full', PRIORITY_DOT[task.priority])}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
        <p className="min-w-0 truncate text-xs text-fg-subtle" title="The token stays on this device and is not included in backups.">
          Todoist
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <IconButton size="sm" label="Refresh now" onClick={() => void t.refresh()} disabled={t.loading}>
            <RefreshCw size={14} className={cn(t.loading && 'animate-spin')} />
          </IconButton>
          <Button size="sm" variant="ghost" onClick={onDisconnect}>
            Disconnect
          </Button>
        </div>
      </div>
    </div>
  )
}

export function TodoistWidget() {
  const [token, save] = useSecret('todoist-token')
  if (token === undefined) return null

  if (!token) {
    return (
      <ConnectPanel
        intro="Show what’s due today and overdue in Todoist, tick tasks off and add new ones."
        fieldLabel="Todoist API token"
        placeholder="Paste your token"
        masked
        why="so it can read and update your tasks. Nothing else."
        help="In Todoist: Settings, Integrations, Developer, “API token”. It is used only to talk to Todoist."
        disclosure="Stilltab asks your browser for access to api.todoist.com only. The token stays on this device and is left out of backups. Tasks go straight between your browser and Todoist: no Stilltab server."
        prepare={(input) => {
          const value = input.trim()
          return value ? { ok: true, value, origin: TODOIST_ORIGIN } : { ok: false, message: 'Paste your Todoist API token.' }
        }}
        verify={async (value) => void (await todoistSource(value).listDue())}
        onConnect={save}
      />
    )
  }
  return <Tasks token={token} onDisconnect={() => void disconnect(TODOIST_ORIGIN, () => save(null))} />
}
