import { useRef, useState } from 'react'
import { Check, Plus, Trash2 } from 'lucide-react'
import { cn } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'

export function TasksWidget() {
  const tasks = useWorkspace((s) => s.tasks)
  const add = useWorkspace((s) => s.addTask)
  const toggle = useWorkspace((s) => s.toggleTask)
  const rename = useWorkspace((s) => s.renameTask)
  const remove = useWorkspace((s) => s.removeTask)
  const clearDone = useWorkspace((s) => s.clearDone)
  const [draft, setDraft] = useState('')
  const [showDone, setShowDone] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const open = tasks.filter((t) => !t.done)
  const done = tasks.filter((t) => t.done)

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const v = draft.trim()
          if (!v) return
          add(v)
          setDraft('')
        }}
        className="flex h-10 items-center gap-2 rounded-field bg-surface-sunken px-3 focus-within:bg-surface-hover"
      >
        <Plus size={16} className="shrink-0 text-fg-subtle" aria-hidden />
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a task"
          aria-label="Add a task"
          className="h-full w-full bg-transparent text-base text-fg placeholder:text-fg-subtle outline-none focus-visible:outline-none"
        />
      </form>

      {open.length === 0 ? (
        <div className="grid gap-1 px-1 py-4 text-center">
          <p className="text-base text-fg">{done.length ? 'All done for now.' : 'Nothing on your list.'}</p>
          <p className="text-sm text-fg-subtle">{done.length ? 'Enjoy the quiet.' : 'Add one thing worth doing today.'}</p>
        </div>
      ) : (
        <ul className="grid">
          {open.map((t) => (
            <TaskRow key={t.id} id={t.id} title={t.title} done={false} onToggle={toggle} onRename={rename} onRemove={remove} />
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <div className="border-t border-line pt-2">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowDone((v) => !v)}
              aria-expanded={showDone}
              className="rounded-md px-1 py-1 text-sm text-fg-muted hover:text-fg"
            >
              {showDone ? 'Hide' : 'Show'} completed ({done.length})
            </button>
            {showDone && (
              <button type="button" onClick={clearDone} className="rounded-md px-1 py-1 text-sm text-fg-subtle hover:text-fg">
                Clear
              </button>
            )}
          </div>
          {showDone && (
            <ul className="grid">
              {done.map((t) => (
                <TaskRow key={t.id} id={t.id} title={t.title} done onToggle={toggle} onRename={rename} onRemove={remove} />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

type RowProps = {
  id: string
  title: string
  done: boolean
  onToggle: (id: string) => void
  onRename: (id: string, title: string) => void
  onRemove: (id: string) => void
}

function TaskRow({ id, title, done, onToggle, onRename, onRemove }: RowProps) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(title)

  const commit = () => {
    const v = value.trim()
    if (v && v !== title) onRename(id, v)
    else setValue(title)
    setEditing(false)
  }

  return (
    <li className="group flex min-h-10 items-center gap-3 rounded-field px-1 hover:bg-surface-sunken">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={done ? `Mark "${title}" as not done` : `Complete "${title}"`}
        onClick={() => onToggle(id)}
        className={cn(
          "relative grid size-[18px] shrink-0 place-items-center rounded-full border before:absolute before:-inset-3.5 before:content-[''] transition-[background-color,border-color] duration-200 ease-calm",
          done ? 'border-accent bg-accent text-accent-fg' : 'border-fg-subtle hover:border-fg-muted',
        )}
      >
        {done && <Check size={11} strokeWidth={3} />}
      </button>
      {editing ? (
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') {
              setValue(title)
              setEditing(false)
            }
          }}
          aria-label="Edit task"
          className="h-8 min-w-0 flex-1 rounded-md bg-surface-hover px-2 text-base text-fg outline-none"
        />
      ) : (
        <button
          type="button"
          onDoubleClick={() => !done && setEditing(true)}
          onKeyDown={(e) => e.key === 'Enter' && !done && setEditing(true)}
          title={done ? undefined : 'Double-click to edit'}
          className={cn(
            'min-w-0 flex-1 truncate py-2 text-left text-base',
            done ? 'text-fg-subtle line-through decoration-fg-subtle/60' : 'text-fg',
          )}
        >
          {title}
        </button>
      )}
      <button
        type="button"
        onClick={() => onRemove(id)}
        aria-label={`Delete "${title}"`}
        className="grid size-7 shrink-0 place-items-center rounded-full text-fg-subtle opacity-0 transition-opacity hover:text-fg group-hover:opacity-100 focus-visible:opacity-100"
      >
        <Trash2 size={14} />
      </button>
    </li>
  )
}
