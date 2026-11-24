import { cn } from '../cn'

type Option<T extends string> = { value: T; label: string }
type Props<T extends string> = {
  value: T
  onChange: (v: T) => void
  options: Option<T>[]
  label: string
  size?: 'sm' | 'md'
}

/** A compact radio group. Arrow keys move between options. */
export function Segmented<T extends string>({ value, onChange, options, label, size = 'md' }: Props<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex rounded-control bg-surface-sunken p-1"
      onKeyDown={(e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
        e.preventDefault()
        const i = options.findIndex((o) => o.value === value)
        const next = options[(i + (e.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length]
        onChange(next.value)
        ;(e.currentTarget.querySelector(`[data-value="${next.value}"]`) as HTMLElement | null)?.focus()
      }}
    >
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            data-value={o.value}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex-1 rounded-[9px] font-medium transition-[background-color,color,box-shadow] duration-200 ease-calm',
              size === 'md' ? 'h-8 text-sm' : 'h-7 text-xs',
              active ? 'bg-surface-strong text-fg shadow-soft' : 'text-fg-muted hover:text-fg',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
