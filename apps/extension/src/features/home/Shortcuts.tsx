import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { faviconUrl, isPlaceholderFavicon } from '@/shared/platform/favicon'
import { Folder, Pencil, Plus } from 'lucide-react'
import { SHORTCUT_ICONS } from '@/data/shortcutIcons'
import { shortcuts as shortcutRules, type Shortcut } from '@stilltab/core'
import { cn, useDismiss } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { ShortcutDialog } from './ShortcutDialog'
import { useShortcutDrag } from './useShortcutDrag'

const MAX_SHORTCUTS = 24

type GlyphSource = Pick<Shortcut, 'title' | 'monogram' | 'icon' | 'customIcon'> & { url?: string }

function Monogram({ s, size }: { s: GlyphSource; size: number }) {
  const letters = (s.monogram || s.title.trim().charAt(0) || '?').slice(0, 2)
  return (
    <span
      aria-hidden
      className="font-display leading-none"
      style={{ fontSize: size * 1.05, fontVariationSettings: "'opsz' 48, 'SOFT' 100" }}
    >
      {letters}
    </span>
  )
}

/** The site's own icon on a small light plate, so dark and light favicons both read. */
export function SiteIcon({ url, title, size = 22 }: { url: string; title: string; size?: number }) {
  const src = faviconUrl(url, 64)
  const [state, setState] = useState<'loading' | 'ok' | 'failed'>('loading')
  useEffect(() => setState('loading'), [src])
  if (!src || state === 'failed') return <Monogram s={{ title }} size={size} />
  return (
    <span
      aria-hidden
      className={cn(
        'grid place-items-center rounded-[10px] bg-plate shadow-soft transition-opacity duration-300',
        state === 'loading' && 'opacity-0',
      )}
      style={{ width: size + 12, height: size + 12 }}
    >
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        draggable={false}
        onLoad={async (e) => setState((await isPlaceholderFavicon(e.currentTarget)) ? 'failed' : 'ok')}
        onError={() => setState('failed')}
        style={{ width: size, height: size }}
      />
    </span>
  )
}

export function ShortcutGlyph({ s, size = 22 }: { s: GlyphSource; size?: number }) {
  if (s.customIcon) return <img src={s.customIcon} alt="" aria-hidden width={size} height={size} className="object-contain" />
  if (!s.icon && s.url) return <SiteIcon url={s.url} title={s.title} size={size} />
  const Icon = s.icon && s.icon !== 'letter' ? SHORTCUT_ICONS[s.icon] : undefined
  if (Icon) return <Icon size={size} strokeWidth={1.6} aria-hidden />
  return <Monogram s={s} size={size} />
}

export function Shortcuts({ align = 'center' }: { align?: 'center' | 'start' }) {
  const shortcuts = useWorkspace((s) => s.shortcuts)
  const shortcutOpacity = useWorkspace((s) => s.shortcutOpacity)
  const showShortcutAdd = useWorkspace((s) => s.showShortcutAdd)
  const move = useWorkspace((s) => s.moveShortcut)
  const [editing, setEditing] = useState<Shortcut | 'new' | null>(null)
  const [announce, setAnnounce] = useState('')
  const listRef = useRef<HTMLUListElement>(null)
  const entries = shortcutRules.groupShortcuts(shortcuts)
  // Dragging works on what is shown: a folder stands for its first member, and a drop maps back to a slot in the full list.
  const moveEntry = (id: string, toTop: number) => {
    const target = entries[Math.max(0, Math.min(entries.length - 1, toTop))]
    const to = target ? shortcuts.findIndex((s) => s.id === target.id) : -1
    if (to >= 0) move(id, to)
  }
  const { drag, previewIds, onPointerDown, wasDragged } = useShortcutDrag(
    entries.map((e) => e.id),
    listRef,
    moveEntry,
  )
  const byId = new Map(shortcuts.map((s) => [s.id, s]))
  const entryById = new Map(entries.map((e) => [e.id, e]))
  const ordered = previewIds.map((id) => entryById.get(id)).filter((e): e is shortcutRules.ShortcutEntry => !!e)
  const [openFolder, setOpenFolder] = useState<string | null>(null)

  const onKey = (e: React.KeyboardEvent, s: Shortcut, index: number) => {
    if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
    e.preventDefault()
    const to = Math.max(0, Math.min(entries.length - 1, index + (e.key === 'ArrowLeft' ? -1 : 1)))
    if (to === index) return
    moveEntry(s.id, to)
    setAnnounce(`${s.title} moved to position ${to + 1} of ${entries.length}`)
  }

  // Centred: the box is one row tall and extra rows overflow downward, so the clock above does not jump when the row wraps.
  return (
    <nav aria-label="Shortcuts" className={cn('w-full', align === 'center' && 'h-[5.6rem]')}>
      <ul
        ref={listRef}
        className={cn(
          'relative flex flex-wrap gap-x-2 gap-y-4 sm:gap-x-3 2xl:gap-x-4',
          align === 'center' ? 'justify-center' : 'justify-start',
        )}
      >
        {ordered.map((entry, index) =>
          entry.kind === 'folder' ? (
            <FolderTile
              key={entry.id}
              entry={entry}
              open={openFolder === entry.id}
              onToggle={() => !wasDragged() && setOpenFolder(openFolder === entry.id ? null : entry.id)}
              onEdit={setEditing}
              onPointerDown={(e) => onPointerDown(e, entry.id)}
              dragging={drag?.id === entry.id}
            />
          ) : (
            <li key={entry.id} data-sid={entry.id} className="group/tile relative">
              {(() => {
                const s = entry.shortcut
                return (
                  <>
                    <a
                      href={s.url}
                      draggable={false}
                      aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight"
                      onPointerDown={(e) => onPointerDown(e, s.id)}
                      onClick={(e) => wasDragged() && e.preventDefault()}
                      onKeyDown={(e) => onKey(e, s, index)}
                      className={cn(
                        'st-canvas-text flex w-[4.5rem] touch-none select-none flex-col items-center gap-2 rounded-tile pt-0.5 outline-offset-4',
                        drag?.id === s.id && 'opacity-35',
                      )}
                      onContextMenu={(e) => {
                        e.preventDefault()
                        setEditing(s)
                      }}
                    >
                      <span
                        className={cn(
                          'grid size-14 place-items-center rounded-tile text-canvas backdrop-blur-xl',
                          'shadow-[inset_0_0_0_1px_var(--st-canvas-line)]',
                          'transition-[background-color,transform] duration-200 ease-calm',
                          !drag && 'group-hover/tile:bg-canvas-chip-hover group-hover/tile:-translate-y-0.5',
                          drag?.id === s.id && 'shadow-[inset_0_0_0_2px_var(--st-accent)]',
                        )}
                        style={{ backgroundColor: 'color-mix(in srgb, var(--st-shortcut-color) var(--st-shortcut-opacity), transparent)' }}
                      >
                        <ShortcutGlyph s={s} />
                      </span>
                      <span className="w-full truncate text-center text-xs font-medium text-canvas-muted transition-colors group-hover/tile:text-canvas">
                        {s.title}
                      </span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setEditing(s)}
                      aria-label={`Edit ${s.title}`}
                      title={`Edit ${s.title}`}
                      className={cn(
                        'absolute -top-2 -right-0.5 grid size-7 place-items-center rounded-full',
                        'bg-surface-strong text-fg-muted shadow-soft hover:text-fg',
                        'opacity-0 transition-opacity duration-150 group-hover/tile:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-80',
                        drag && 'hidden',
                      )}
                    >
                      <Pencil size={11} />
                    </button>
                  </>
                )
              })()}
            </li>
          ),
        )}
        {showShortcutAdd && shortcuts.length < MAX_SHORTCUTS && (
          <li>
            <button
              type="button"
              onClick={() => setEditing('new')}
              className="group/add st-canvas-text flex w-[4.5rem] flex-col items-center gap-2 pt-0.5"
            >
              <span className="grid size-14 place-items-center rounded-tile text-canvas-subtle shadow-[inset_0_0_0_1px_var(--st-canvas-line)] transition-colors duration-200 group-hover/add:bg-canvas-chip group-hover/add:text-canvas">
                <Plus size={20} strokeWidth={1.6} />
              </span>
              <span className="text-xs font-medium text-canvas-subtle transition-colors group-hover/add:text-canvas-muted">
                {shortcuts.length === 0 ? 'Add a site' : 'Add'}
              </span>
            </button>
          </li>
        )}
      </ul>
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
      {drag && entryById.get(drag.id) && (
        <DragGhost
          drag={drag}
          s={byId.get(drag.id) as Shortcut}
          folder={entryById.get(drag.id)?.kind === 'folder' ? (entryById.get(drag.id) as { name: string }).name : undefined}
        />
      )}
      <ShortcutDialog value={editing} onClose={() => setEditing(null)} />
    </nav>
  )
}

/** The lifted tile that follows the pointer. Portalled to the app root: ancestors may carry transforms that break `fixed`. */
function DragGhost({ drag, s, folder }: { drag: { x: number; y: number; w: number }; s: Shortcut; folder?: string }) {
  return createPortal(
    <div
      aria-hidden
      className="st-canvas-text pointer-events-none fixed top-0 left-0 z-50 flex flex-col items-center gap-2 pt-0.5"
      style={{ width: drag.w, transform: `translate(${drag.x}px, ${drag.y}px) scale(1.08)`, willChange: 'transform' }}
    >
      <span className="grid size-14 place-items-center rounded-tile bg-canvas-chip-hover text-canvas shadow-[0_12px_32px_rgb(0_0_0/0.35),inset_0_0_0_1px_var(--st-canvas-line)] backdrop-blur-xl">
        {folder ? <Folder size={22} strokeWidth={1.6} aria-hidden /> : <ShortcutGlyph s={s} />}
      </span>
      <span className="w-full truncate text-center text-xs font-medium text-canvas">{folder ?? s.title}</span>
    </div>,
    document.getElementById('st-root') ?? document.body,
  )
}

/** A folder: one tile that opens a small list of its sites. Right-click or the pencil on a site edits it. */
function FolderTile({
  entry,
  open,
  onToggle,
  onEdit,
  onPointerDown,
  dragging,
}: {
  entry: Extract<shortcutRules.ShortcutEntry, { kind: 'folder' }>
  open: boolean
  onToggle: () => void
  onEdit: (s: Shortcut) => void
  onPointerDown: (e: React.PointerEvent<HTMLElement>) => void
  dragging: boolean
}) {
  const ref = useRef<HTMLLIElement>(null)
  useDismiss(ref, () => open && onToggle(), open)
  return (
    <li ref={ref} data-sid={entry.id} className="group/tile relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${entry.name} folder, ${entry.items.length} sites`}
        onClick={onToggle}
        onPointerDown={onPointerDown}
        className={cn(
          'st-canvas-text flex w-[4.5rem] touch-none select-none flex-col items-center gap-2 rounded-tile pt-0.5 outline-offset-4',
          dragging && 'opacity-35',
        )}
      >
        <span
          className={cn(
            'grid size-14 place-items-center rounded-tile text-canvas backdrop-blur-xl bg-canvas-chip shadow-[inset_0_0_0_1px_var(--st-canvas-line)] transition-[background-color,transform] duration-200 ease-calm',
            'group-hover/tile:bg-canvas-chip-hover group-hover/tile:-translate-y-0.5',
            open && 'shadow-[inset_0_0_0_2px_var(--st-accent)]',
          )}
        >
          <Folder size={22} strokeWidth={1.6} aria-hidden />
        </span>
        <span className="w-full truncate text-center text-xs font-medium text-canvas-muted group-hover/tile:text-canvas">{entry.name}</span>
      </button>
      {open && !dragging && (
        <ul className="st-surface st-surface-solid st-anim-rise absolute left-1/2 top-[calc(100%+8px)] z-30 grid w-56 -translate-x-1/2 gap-0.5 p-1.5">
          {entry.items.map((s) => (
            <li key={s.id} className="group/row flex items-center gap-1">
              <a
                href={s.url}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-field px-2 py-1.5 text-base text-fg hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="grid size-7 shrink-0 place-items-center">
                  <ShortcutGlyph s={s} size={16} />
                </span>
                <span className="truncate">{s.title}</span>
              </a>
              <button
                type="button"
                aria-label={`Edit ${s.title}`}
                onClick={() => onEdit(s)}
                className="grid size-7 shrink-0 place-items-center rounded-full text-fg-subtle hover:text-fg"
              >
                <Pencil size={11} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}
