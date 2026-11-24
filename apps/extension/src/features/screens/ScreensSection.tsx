import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { allPinned, MAX_SCREEN_NAME, MAX_SCREENS, screenList } from '@stilltab/core'
import { Button, cn, IconButton, inputClass } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { Section } from '@/features/studio/Section'
import { screenActions } from './screenActions'

/** The name is edited as a draft and saved on Enter or blur, so it can be emptied while typing. */
function NameField({ id, name }: { id: string; name: string }) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    if (draft !== null) screenActions.rename(id, draft)
    setDraft(null)
  }
  return (
    <input
      aria-label="Screen name"
      value={draft ?? name}
      maxLength={MAX_SCREEN_NAME}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') setDraft(null)
      }}
      className={cn(inputClass, 'h-8 w-full min-w-0 text-sm')}
    />
  )
}

export function ScreensSection() {
  const parked = useWorkspace((s) => s.screens)
  const order = useWorkspace((s) => s.screenOrder)
  const activeScreenId = useWorkspace((s) => s.activeScreenId)
  const screenName = useWorkspace((s) => s.screenName)
  const pinned = useWorkspace((s) => s.pinned)
  const list = screenList({ screens: parked, screenOrder: order, activeScreenId, screenName })
  const count = (id: string) =>
    allPinned(id === activeScreenId ? pinned : (parked.find((x) => x.id === id)?.pinned ?? { left: [], right: [] })).length

  return (
    <Section
      title="Screens"
      hint="Separate pages of widgets. Switch with a swipe or the dots at the bottom of the page. A widget lives on one screen."
    >
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
        {list.map((s, i) => (
          <li
            key={s.id}
            className="grid min-w-0 grid-cols-[minmax(0,1fr)_5.5rem_1.75rem_1.75rem_1.75rem] items-center gap-1 rounded-[12px] bg-surface-sunken py-1 pr-1 pl-2"
          >
            <NameField id={s.id} name={s.name} />
            <button
              type="button"
              disabled={s.active}
              onClick={() => screenActions.activate(s.id)}
              className="rounded-full px-1 text-center text-xs whitespace-nowrap text-fg-subtle enabled:hover:text-fg"
              title={s.active ? 'You are on this screen' : 'Go to this screen'}
            >
              {s.active ? 'Current' : 'Go to'} · {count(s.id)}
            </button>
            <IconButton size="sm" label={`Move ${s.name} earlier`} disabled={i === 0} onClick={() => screenActions.move(s.id, -1)}>
              <ArrowUp size={14} />
            </IconButton>
            <IconButton
              size="sm"
              label={`Move ${s.name} later`}
              disabled={i === list.length - 1}
              onClick={() => screenActions.move(s.id, 1)}
            >
              <ArrowDown size={14} />
            </IconButton>
            <IconButton
              size="sm"
              label={`Delete ${s.name}`}
              disabled={list.length === 1}
              onClick={() => screenActions.remove(s.id)}
              title={list.length === 1 ? 'You need at least one screen' : `Delete ${s.name}; its widgets go back to the dock`}
            >
              <Trash2 size={14} />
            </IconButton>
          </li>
        ))}
      </ul>
      <Button
        size="sm"
        icon={<Plus size={14} />}
        disabled={list.length >= MAX_SCREENS}
        onClick={() => screenActions.add()}
        className="justify-self-start"
      >
        {list.length >= MAX_SCREENS ? `Up to ${MAX_SCREENS} screens` : 'Add a screen'}
      </Button>
    </Section>
  )
}
