import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { MAX_CUSTOM_WIDGETS } from '@stilltab/core'
import { Button, Dialog, IconButton } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { Section } from '@/features/studio/Section'
import { deleteCustomWidget } from './actions'
import { customIcon } from './icons'

/** "Your widgets" in Studio: create, edit and delete the widgets the user built. */
export function CustomWidgetsSection({ onEdit }: { onEdit: (id?: string) => void }) {
  const widgets = useWorkspace((s) => s.customWidgets)
  const [doomed, setDoomed] = useState<string | null>(null)
  const target = widgets.find((w) => w.id === doomed)
  const full = widgets.length >= MAX_CUSTOM_WIDGETS

  return (
    <Section title="Your widgets" hint="Build a small widget of your own from text, lines, notes and countdowns. No code.">
      {widgets.length > 0 && (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
          {widgets.map((w) => {
            const Icon = customIcon(w.icon)
            return (
              <li key={w.id} className="flex min-w-0 items-center gap-1 rounded-[12px] bg-surface-sunken py-1 pr-1 pl-3">
                <Icon size={15} strokeWidth={1.7} className="mr-1 shrink-0 text-fg-muted" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-base text-fg">{w.name}</span>
                <IconButton size="sm" label={`Edit ${w.name}`} onClick={() => onEdit(w.id)}>
                  <Pencil size={14} />
                </IconButton>
                <IconButton size="sm" label={`Delete ${w.name}`} onClick={() => setDoomed(w.id)}>
                  <Trash2 size={14} />
                </IconButton>
              </li>
            )
          })}
        </ul>
      )}
      <div className="flex items-center gap-3">
        <Button icon={<Plus size={15} />} disabled={full} onClick={() => onEdit(undefined)}>
          Create a widget
        </Button>
        {full && <span className="text-sm text-fg-subtle">Limit of {MAX_CUSTOM_WIDGETS} reached.</span>}
      </div>
      <Dialog
        open={!!target}
        onClose={() => setDoomed(null)}
        title={`Delete ${target?.name ?? 'widget'}?`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDoomed(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (doomed) deleteCustomWidget(doomed)
                setDoomed(null)
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-base text-fg-muted">
          Everything you typed into it is deleted too, and it leaves your dock and page. This cannot be undone.
        </p>
      </Dialog>
    </Section>
  )
}
