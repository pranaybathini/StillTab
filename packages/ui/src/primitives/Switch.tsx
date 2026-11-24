import { useId } from 'react'
import { cn } from '../cn'

type Props = { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }

export function Switch({ checked, onChange, label, description }: Props) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <label htmlFor={id} className="grid cursor-pointer">
        <span className="text-base text-fg">{label}</span>
        {description && <span className="text-sm text-fg-subtle">{description}</span>}
      </label>
      <button
        id={id}
        role="switch"
        type="button"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-10 shrink-0 rounded-full transition-colors duration-200 ease-calm',
          checked ? 'bg-accent' : 'bg-line-strong',
        )}
      >
        <span
          className={cn(
            'absolute top-1 left-1 size-4 rounded-full shadow-soft transition-transform duration-200 ease-calm',
            checked ? 'translate-x-4 bg-accent-fg' : 'bg-fg',
          )}
        />
      </button>
    </div>
  )
}
