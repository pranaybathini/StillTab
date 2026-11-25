import { useState } from 'react'
import { AppWindow, ChevronRight, ExternalLink, Pencil, Pin, Trash2, X } from 'lucide-react'
import { hostOf, type Stash, type StashTab } from '@stilltab/core'
import { cn, IconButton } from '@stilltab/ui'
import type { OpenTarget } from '@/shared/platform/tabs'
import { TabFavicon } from './TabFavicon'

type Props = {
  stash: Stash
  /** Indices of tabs to show (all of them unless a search narrowed it). */
  visible: number[]
  searching: boolean
  onRestore: (tabs: StashTab[], target: OpenTarget) => void
  onRename: (name: string) => void
  onDelete: () => void
  onRemoveTab: (index: number) => void
}

/** Rows past this are behind "Show all", so a 300-tab stash does not render 300 rows at once. */
const FIRST_ROWS = 60

const when = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

export function StashCard({ stash, visible, searching, onRestore, onRename, onDelete, onRemoveTab }: Props) {
  const [open, setOpen] = useState(false)
  const [all, setAll] = useState(false)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(stash.name)
  const expanded = open || searching
  const rows = all ? visible : visible.slice(0, FIRST_ROWS)
  const count = stash.tabs.length

  const commit = () => {
    if (name.trim() && name.trim() !== stash.name) onRename(name)
    else setName(stash.name)
    setEditing(false)
  }

  return (
    <li className="min-w-0 overflow-hidden rounded-field bg-surface-sunken">
      <div className="flex items-center gap-1 p-1.5">
        {editing ? (
          <input
            autoFocus
            value={name}
            maxLength={80}
            aria-label="Stash name"
            onChange={(e) => setName(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit()
              if (e.key === 'Escape') {
                setName(stash.name)
                setEditing(false)
              }
            }}
            className="h-9 min-w-0 flex-1 rounded-md bg-surface-hover px-2 text-base text-fg outline-none"
          />
        ) : (
          <button
            type="button"
            aria-expanded={expanded}
            aria-label={`${stash.name}, ${count} ${count === 1 ? 'tab' : 'tabs'}. ${expanded ? 'Collapse' : 'Expand'}`}
            onClick={() => setOpen((v) => !v)}
            className="flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 text-left hover:bg-surface-hover"
          >
            <ChevronRight
              size={14}
              aria-hidden
              className={cn('shrink-0 text-fg-subtle transition-transform duration-200 ease-calm', expanded && 'rotate-90')}
            />
            <span className="grid min-w-0 grid-cols-[minmax(0,1fr)]">
              <span className="truncate text-base text-fg">{stash.name}</span>
              <span className="truncate text-sm text-fg-subtle">
                {count} {count === 1 ? 'tab' : 'tabs'} · {when(stash.createdAt)}
              </span>
            </span>
          </button>
        )}
        <div className="flex shrink-0 items-center">
          <IconButton size="sm" label={`Restore all ${count} tabs of ${stash.name} here`} onClick={() => onRestore(stash.tabs, 'here')}>
            <ExternalLink size={15} />
          </IconButton>
          <IconButton size="sm" label={`Restore ${stash.name} in a new window`} onClick={() => onRestore(stash.tabs, 'window')}>
            <AppWindow size={15} />
          </IconButton>
          <IconButton size="sm" label={`Rename ${stash.name}`} onClick={() => setEditing(true)}>
            <Pencil size={14} />
          </IconButton>
          <IconButton size="sm" label={`Delete ${stash.name}`} onClick={onDelete}>
            <Trash2 size={14} />
          </IconButton>
        </div>
      </div>
      {expanded && (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-px px-1.5 pb-1.5">
          {rows.map((i) => {
            const t = stash.tabs[i]
            return (
              <li key={`${i}-${t.url}`} className="group flex min-h-9 items-center gap-2 rounded-md px-1.5 hover:bg-surface-hover">
                <TabFavicon url={t.url} />
                <button
                  type="button"
                  onClick={() => onRestore([t], 'here')}
                  title={`${t.title}\n${t.url}`}
                  aria-label={`Open ${t.title}`}
                  className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] text-left"
                >
                  <span className="flex min-w-0 items-center gap-1 text-sm text-fg">
                    {t.pinned && <Pin size={11} aria-label="Pinned" className="shrink-0 text-fg-subtle" />}
                    <span className="min-w-0 truncate">{t.title}</span>
                  </span>
                  <span className="truncate text-xs text-fg-subtle">{hostOf(t.url)}</span>
                </button>
                <IconButton
                  size="sm"
                  label={`Remove ${t.title} from stash`}
                  onClick={() => onRemoveTab(i)}
                  className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <X size={13} />
                </IconButton>
              </li>
            )
          })}
          {!all && visible.length > FIRST_ROWS && (
            <li>
              <button
                type="button"
                onClick={() => setAll(true)}
                className="h-8 w-full rounded-md text-sm text-fg-muted hover:bg-surface-hover hover:text-fg"
              >
                Show all {visible.length} tabs
              </button>
            </li>
          )}
        </ul>
      )}
    </li>
  )
}
