import { useState } from 'react'
import { Pause, Play, RotateCcw, X } from 'lucide-react'
import { readWidgetData, timeTracker as tt, uid, writeWidgetData } from '@stilltab/core'
import { cn, inputClass, useNow } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { useWidgetId } from '@/features/widgets/runtime/widgetId'

/** A stopwatch per task: one runs at a time, the totals stay until you reset them. */
export function TimeTrackerWidget() {
  const wid = useWidgetId('timetracker')
  const state = tt.readTracker(useWorkspace((s) => readWidgetData(s.widgetData, wid, 'state')))
  const set = useWorkspace((s) => s.set)
  const [label, setLabel] = useState('')
  const now = useNow(state.running ? 1000 : 60_000).getTime()

  const write = (next: tt.TrackerState) => set('widgetData', writeWidgetData(useWorkspace.getState().widgetData, wid, 'state', next))
  const add = () => {
    write(tt.addItem(state, label, uid()))
    setLabel('')
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      {state.items.length > 0 && (
        <ul className="grid">
          {state.items.map((i) => {
            const live = state.running?.id === i.id
            return (
              <li key={i.id} className="group flex items-center gap-2 border-b border-line py-2 last:border-0">
                <button
                  type="button"
                  aria-label={live ? `Pause ${i.label}` : `Start ${i.label}`}
                  onClick={() => write(tt.toggle(state, i.id, Date.now()))}
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-accent',
                    live ? 'bg-accent text-accent-fg' : 'bg-surface-sunken text-fg-muted hover:text-fg',
                  )}
                >
                  {live ? <Pause size={14} /> : <Play size={14} />}
                </button>
                <span className="min-w-0 flex-1 truncate text-base text-fg">{i.label}</span>
                <span className="font-display text-lg tabular-nums text-fg" style={{ fontWeight: 350 }}>
                  {tt.formatElapsed(tt.elapsed(state, i.id, now))}
                </span>
                <button
                  type="button"
                  aria-label={`Reset ${i.label}`}
                  title="Reset to 0"
                  onClick={() => write(tt.resetItem(state, i.id, Date.now()))}
                  className="text-fg-subtle opacity-0 hover:text-fg group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <RotateCcw size={13} />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${i.label}`}
                  title="Remove"
                  onClick={() => write(tt.removeItem(state, i.id))}
                  className="text-fg-subtle opacity-0 hover:text-fg group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <X size={14} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input
          aria-label="Add something to track"
          className={inputClass}
          placeholder={state.items.length >= tt.MAX_TRACKED ? 'List is full' : 'What are you working on?'}
          value={label}
          maxLength={40}
          disabled={state.items.length >= tt.MAX_TRACKED}
          onChange={(e) => setLabel(e.target.value)}
        />
      </form>
    </div>
  )
}
