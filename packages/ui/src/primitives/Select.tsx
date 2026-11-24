import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '../cn'
import { Layer } from './Layer'

export type SelectOption<T extends string> = { value: T; label: string; hint?: string; icon?: ReactNode }

type Props<T extends string> = {
  value: T | ''
  onChange: (v: T) => void
  options: SelectOption<T>[]
  label: string
  placeholder?: string
  /** Visually hide the label (it remains available to screen readers). */
  hideLabel?: boolean
  size?: 'sm' | 'md'
}

/** A listbox dropdown that matches the rest of the UI (native selects can't be styled). */
export function Select<T extends string>({ value, onChange, options, label, placeholder = 'Choose…', hideLabel, size = 'md' }: Props<T>) {
  const id = useId()
  const btn = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxH: number }>()
  const current = options.find((o) => o.value === value)

  const place = () => {
    const r = btn.current?.getBoundingClientRect()
    if (!r) return
    const below = window.innerHeight - r.bottom - 12
    const above = r.top - 12
    const want = Math.min(options.length * 40 + 12, 300)
    if (below >= want || below >= above) setPos({ left: r.left, width: r.width, top: r.bottom + 6, maxH: Math.min(300, below) })
    else setPos({ left: r.left, width: r.width, bottom: window.innerHeight - r.top + 6, maxH: Math.min(300, above) })
  }

  useLayoutEffect(() => {
    if (!open) return setPos(undefined)
    place()
    setActive(
      Math.max(
        0,
        options.findIndex((o) => o.value === value),
      ),
    )
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      const t = e.target as Node
      if (btn.current?.contains(t) || list.current?.contains(t)) return
      setOpen(false)
    }
    const reflow = () => place()
    document.addEventListener('pointerdown', close)
    window.addEventListener('resize', reflow)
    window.addEventListener('scroll', reflow, true)
    return () => {
      document.removeEventListener('pointerdown', close)
      window.removeEventListener('resize', reflow)
      window.removeEventListener('scroll', reflow, true)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  // Move focus into the list once it has been positioned and rendered.
  const ready = open && !!pos
  useEffect(() => {
    if (ready) list.current?.focus({ preventScroll: true })
  }, [ready])

  useEffect(() => {
    if (open) list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const choose = (i: number) => {
    const o = options[i]
    if (!o) return
    onChange(o.value)
    setOpen(false)
    btn.current?.focus()
  }

  return (
    <div className="grid gap-1.5">
      <span id={`${id}-label`} className={cn('text-sm text-fg-muted', hideLabel && 'sr-only')}>
        {label}
      </span>
      <button
        ref={btn}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            setOpen(true)
          }
        }}
        className={cn(
          'flex w-full min-w-0 items-center gap-2 rounded-field bg-surface-sunken px-3 text-left transition-colors duration-150 hover:bg-surface-hover',
          size === 'md' ? 'h-10 text-base' : 'h-9 text-sm',
          open && 'bg-surface-hover',
        )}
      >
        {current?.icon}
        <span id={`${id}-value`} className={cn('min-w-0 flex-1 truncate', current ? 'text-fg' : 'text-fg-subtle')}>
          {current?.label ?? placeholder}
        </span>
        <ChevronDown size={15} className={cn('shrink-0 text-fg-subtle transition-transform duration-200', open && 'rotate-180')} />
      </button>

      {open && pos && (
        <Layer>
          <ul
            ref={list}
            role="listbox"
            tabIndex={-1}
            aria-labelledby={`${id}-label`}
            aria-activedescendant={`${id}-opt-${active}`}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((i) => Math.min(i + 1, options.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((i) => Math.max(i - 1, 0))
              } else if (e.key === 'Home') setActive(0)
              else if (e.key === 'End') setActive(options.length - 1)
              else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                choose(active)
              } else if (e.key === 'Escape' || e.key === 'Tab') {
                e.preventDefault()
                setOpen(false)
                btn.current?.focus()
              } else if (e.key.length === 1) {
                const i = options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()))
                if (i >= 0) setActive(i)
              }
            }}
            style={{
              position: 'fixed',
              left: pos.left,
              width: Math.max(pos.width, 200),
              top: pos.top,
              bottom: pos.bottom,
              maxHeight: pos.maxH,
            }}
            className="st-surface st-surface-solid st-scroll st-anim-rise z-[60] overflow-y-auto p-1.5 outline-none"
          >
            {options.map((o, i) => {
              const selected = o.value === value
              return (
                <li
                  key={o.value}
                  id={`${id}-opt-${i}`}
                  data-i={i}
                  role="option"
                  aria-selected={selected}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => choose(i)}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-base',
                    i === active ? 'bg-surface-hover text-fg' : 'text-fg-muted',
                  )}
                >
                  {o.icon}
                  <span className="min-w-0 flex-1 truncate">{o.label}</span>
                  {o.hint && <span className="shrink-0 text-sm text-fg-subtle">{o.hint}</span>}
                  <Check size={14} className={cn('shrink-0 text-accent', !selected && 'invisible')} />
                </li>
              )
            })}
          </ul>
        </Layer>
      )}
    </div>
  )
}
