import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { pathTo, type BookmarkIndex, type BookmarkItem } from '@stilltab/core'
import { Button, cn, Dialog, Layer, TextField } from '@stilltab/ui'
import { editBookmarks } from '@/shared/platform/browserLinks'

export type MenuItem = { label: string; run: () => void; danger?: boolean }
export type MenuState = { x: number; y: number; items: MenuItem[]; title: string; colors?: { value?: string; pick: (c?: string) => void } }

export const FOLDER_COLORS = [
  ['Moss', '#8fb573'],
  ['Sky', '#6fa8dc'],
  ['Sand', '#d9b36c'],
  ['Clay', '#d98a72'],
  ['Heather', '#b08fc7'],
] as const

/** The right-click and "more" menu. Arrow keys move, Escape closes and focus returns where it came from. */
export function Menu({ menu, onClose }: { menu: MenuState; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState({ x: menu.x, y: menu.y })
  useLayoutEffect(() => {
    const el = ref.current!
    setAt({ x: Math.min(menu.x, window.innerWidth - el.offsetWidth - 8), y: Math.min(menu.y, window.innerHeight - el.offsetHeight - 8) })
    const from = document.activeElement as HTMLElement | null
    el.querySelector<HTMLElement>('[role^=menuitem]')?.focus()
    return () => {
      if (from?.isConnected) from.focus()
    }
  }, [menu])
  useEffect(() => {
    const outside = (e: Event) => !ref.current?.contains(e.target as Node) && onClose()
    window.addEventListener('pointerdown', outside, true)
    window.addEventListener('resize', onClose)
    return () => {
      window.removeEventListener('pointerdown', outside, true)
      window.removeEventListener('resize', onClose)
    }
  }, [onClose])
  const item =
    'flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-sm text-fg hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none'
  return (
    <Layer>
      <div
        ref={ref}
        role="menu"
        aria-label={`Actions for ${menu.title}`}
        data-no-swipe
        className="st-surface st-surface-solid st-anim-fade fixed z-50 w-48 !rounded-[12px] p-1"
        style={{ left: at.x, top: at.y }}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Escape' || e.key === 'Tab') {
            e.preventDefault()
            return onClose()
          }
          const all = Array.from(ref.current!.querySelectorAll<HTMLElement>('[role^=menuitem]'))
          const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
          if (!step) return
          e.preventDefault()
          all[(all.indexOf(document.activeElement as HTMLElement) + step + all.length) % all.length]?.focus()
        }}
      >
        {menu.items.map((i) => (
          <button
            key={i.label}
            type="button"
            role="menuitem"
            className={cn(item, i.danger && 'text-danger')}
            onClick={() => {
              onClose()
              i.run()
            }}
          >
            {i.label}
          </button>
        ))}
        {menu.colors && (
          <div role="group" aria-label="Folder colour" className="mt-1 flex justify-between border-t border-line px-2 pt-2 pb-1">
            {[['No colour', undefined] as const, ...FOLDER_COLORS].map(([name, value]) => (
              <button
                key={name}
                type="button"
                role="menuitemradio"
                aria-checked={menu.colors!.value === value}
                aria-label={name}
                title={name}
                onClick={() => {
                  menu.colors!.pick(value)
                  onClose()
                }}
                className="size-4 rounded-full border border-line-strong aria-checked:ring-2 aria-checked:ring-accent aria-checked:ring-offset-1 aria-checked:ring-offset-surface"
                style={{ background: value }}
              />
            ))}
          </div>
        )}
      </div>
    </Layer>
  )
}

export type Task =
  | { kind: 'add'; parentId: string }
  | { kind: 'folder'; parentId: string }
  | { kind: 'edit'; item: BookmarkItem }
  | { kind: 'move'; item: BookmarkItem }
  | { kind: 'delete'; item: BookmarkItem }
  | { kind: 'group'; item: BookmarkItem; current: string; names: string[] }

const TITLES = { add: 'Add bookmark', folder: 'New folder', edit: 'Edit', move: 'Move to folder', delete: 'Delete', group: 'Change group' }

/** Add, edit, move and delete, each written straight to the browser's bookmarks. */
export function TaskDialog({
  task,
  index,
  onClose,
  onUrlChange,
  onGroup,
}: {
  onGroup: (url: string, name?: string) => void
  task: Task | null
  index: BookmarkIndex
  onClose: () => void
  onUrlChange: (from: string, to: string) => void
}) {
  return (
    <Dialog open={!!task} onClose={onClose} title={task ? TITLES[task.kind] : ''}>
      {task && (
        <TaskForm key={JSON.stringify(task)} task={task} index={index} onClose={onClose} onUrlChange={onUrlChange} onGroup={onGroup} />
      )}
    </Dialog>
  )
}

/** A folder cannot go inside itself. */
const destinations = (index: BookmarkIndex, moving: BookmarkItem) =>
  index.folders
    .map((f) => ({ id: f.id, path: pathTo(index, f.id) }))
    .filter((f) => f.id !== moving.parentId && !f.path.some((p) => p.id === moving.id))

const webAddress = (text: string) => {
  const t = text.trim()
  try {
    const u = new URL(/^[a-z]+:/i.test(t) ? t : `https://${t}`)
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null
  } catch {
    return null
  }
}

function TaskForm({
  task,
  index,
  onClose,
  onUrlChange,
  onGroup,
}: {
  onGroup: (url: string, name?: string) => void
  task: Task
  index: BookmarkIndex
  onClose: () => void
  onUrlChange: (from: string, to: string) => void
}) {
  const item = 'item' in task ? task.item : undefined
  const needsUrl = task.kind === 'add' || (task.kind === 'edit' && !!item?.url)
  const [title, setTitle] = useState(task.kind === 'edit' ? item!.title : '')
  const [url, setUrl] = useState(task.kind === 'edit' ? (item!.url ?? '') : '')
  const options = task.kind === 'move' ? destinations(index, task.item) : []
  const [to, setTo] = useState(options[0]?.id ?? '')
  const [error, setError] = useState<string>()
  const [group, setGroup] = useState(task.kind === 'group' ? task.current : '')
  const [newGroup, setNewGroup] = useState('')

  const run = async (e?: FormEvent) => {
    e?.preventDefault()
    if (task.kind === 'group') {
      onGroup(task.item.url!, newGroup.trim() || group || undefined)
      return onClose()
    }
    const api = editBookmarks()
    if (!api) return
    const href = needsUrl ? webAddress(url) : undefined
    if (href === null) return setError('Enter a web address, like wikipedia.org')
    try {
      if (task.kind === 'add') await api.create({ parentId: task.parentId, title: title.trim() || new URL(href!).hostname, url: href })
      else if (task.kind === 'folder') await api.create({ parentId: task.parentId, title: title.trim() || 'New folder' })
      else if (task.kind === 'edit') {
        await api.update(task.item.id, { title: title.trim() || task.item.title, ...(href ? { url: href } : {}) })
        if (href && task.item.url) onUrlChange(task.item.url, href)
      } else if (task.kind === 'move') await api.move(task.item.id, { parentId: to })
      else if (task.item.url) await api.remove(task.item.id)
      else await api.removeTree(task.item.id)
      onClose()
    } catch {
      setError('Chrome could not make that change. The item may have been moved or deleted.')
    }
  }

  let body: ReactNode
  if (task.kind === 'group')
    body = (
      <>
        <label className="grid gap-1.5 text-sm text-fg-muted">
          Group
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            className="rounded-field border border-line bg-surface-sunken px-3 py-2 text-base text-fg"
          >
            <option value="" className="bg-surface-strong">
              Automatic, from the website
            </option>
            {task.names.map((n) => (
              <option key={n} value={n} className="bg-surface-strong">
                {n}
              </option>
            ))}
          </select>
        </label>
        <TextField label="Or a new group" maxLength={24} value={newGroup} onChange={(e) => setNewGroup(e.target.value)} />
      </>
    )
  else if (task.kind === 'delete')
    body = (
      <p className="text-base text-fg-muted">
        {task.item.url
          ? `“${task.item.title}” will be removed from your browser’s bookmarks.`
          : `“${task.item.title}” and the ${task.item.count} bookmarks in it will be removed from your browser.`}
      </p>
    )
  else if (task.kind === 'move')
    body = options.length ? (
      <label className="grid gap-1.5 text-sm text-fg-muted">
        Folder
        <select
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="rounded-field border border-line bg-surface-sunken px-3 py-2 text-base text-fg"
        >
          {options.map((f) => (
            <option key={f.id} value={f.id} className="bg-surface-strong">
              {f.path.map((p) => p.title).join(' / ')}
            </option>
          ))}
        </select>
      </label>
    ) : (
      <p className="text-base text-fg-muted">There is no other folder to move this to.</p>
    )
  else
    body = (
      <>
        <TextField label="Name" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
        {needsUrl && <TextField label="Web address" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} />}
      </>
    )

  return (
    <form className="grid gap-3" onSubmit={run}>
      {body}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={task.kind === 'move' && !options.length}>
          {task.kind === 'delete' ? 'Delete' : task.kind === 'move' ? 'Move' : 'Save'}
        </Button>
      </div>
    </form>
  )
}
