import { useEffect, useRef, useState } from 'react'
import { Check, Settings2 } from 'lucide-react'
import { activeProfile } from '@stilltab/core'
import { cn, useDismiss } from '@stilltab/ui'
import { useProfileActions } from './useProfileActions'

/**
 * A round button in the dock showing the current profile's initial; opens a short list toward the page.
 * Always shown; with one profile the list is just it plus a way to add more.
 * Keyboard: Up/Down move, Enter switches, Escape closes.
 */
export function QuickSwitch({
  up = false,
  anchor = 'right',
  onManage,
}: {
  up?: boolean
  anchor?: 'left' | 'right'
  /** Opens the Profiles tab of Customise. */
  onManage?: () => void
}) {
  const { index, switchTo } = useProfileActions()
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  useDismiss(root, () => setOpen(false), open)

  useEffect(() => {
    if (open) list.current?.focus()
  }, [open])

  if (!index) return null
  const profiles = index.profiles
  const name = activeProfile(index).name
  const pick = async (id: string) => {
    setOpen(false)
    await switchTo(id)
  }
  const toggle = () => {
    setCursor(
      Math.max(
        0,
        profiles.findIndex((p) => p.id === index.activeId),
      ),
    )
    setOpen(!open)
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setCursor((c) => (c + (e.key === 'ArrowDown' ? 1 : -1) + profiles.length) % profiles.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      void pick(profiles[cursor].id)
    }
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Profile: ${name}`}
        title={`Profile: ${name}`}
        onClick={toggle}
        className={cn(
          'st-canvas-text grid size-9 place-items-center rounded-full text-sm font-semibold text-canvas-muted transition-colors hover:bg-canvas-chip-hover hover:text-canvas',
          open && 'bg-accent text-accent-fg [text-shadow:none]',
        )}
      >
        <span aria-hidden>{name.trim().charAt(0).toUpperCase() || '?'}</span>
      </button>
      {open && (
        <ul
          ref={list}
          role="listbox"
          tabIndex={-1}
          aria-label="Switch profile"
          aria-activedescendant={`profile-opt-${profiles[cursor].id}`}
          onKeyDown={onKey}
          className={cn(
            'st-surface st-surface-solid st-anim-rise absolute z-30 grid w-56 gap-0.5 p-1.5 outline-none',
            anchor === 'left' ? 'left-0' : 'right-0',
            up ? 'bottom-[calc(100%+14px)]' : 'top-[calc(100%+14px)]',
            (up ? 'origin-bottom' : 'origin-top') + (anchor === 'left' ? '-left' : '-right'),
          )}
        >
          {profiles.map((p, i) => (
            <li
              key={p.id}
              id={`profile-opt-${p.id}`}
              role="option"
              aria-selected={p.id === index.activeId}
              onMouseEnter={() => setCursor(i)}
              onClick={() => void pick(p.id)}
              className={cn(
                'flex h-9 cursor-pointer items-center justify-between gap-2 rounded-control px-3 text-base text-fg-muted',
                i === cursor && 'bg-surface-hover text-fg',
              )}
            >
              <span className="truncate">{p.name}</span>
              {p.id === index.activeId && <Check size={14} aria-hidden />}
            </li>
          ))}
          {onManage && (
            <li role="presentation" className="mt-0.5 border-t border-border pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onManage()
                }}
                className="flex h-9 w-full items-center gap-2 rounded-control px-3 text-base text-fg-muted hover:bg-surface-hover hover:text-fg"
              >
                <Settings2 size={14} aria-hidden />
                Manage profiles
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
