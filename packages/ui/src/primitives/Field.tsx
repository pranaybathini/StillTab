import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../cn'

export const inputClass =
  'h-10 w-full rounded-field bg-surface-sunken px-3 text-base text-fg placeholder:text-fg-subtle ' +
  'border border-transparent outline-none transition-[border-color,background-color] duration-150 ' +
  'hover:bg-surface-hover focus:border-line-strong focus:bg-surface-hover focus-visible:outline-none'

type Props = InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: ReactNode; error?: string }

export const TextField = forwardRef<HTMLInputElement, Props>(function TextField({ label, hint, error, className, id, ...rest }, ref) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <div className="grid gap-1.5">
      {label && (
        <label htmlFor={fid} className="text-sm text-fg-muted">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={fid}
        aria-invalid={!!error || undefined}
        aria-describedby={error || hint ? `${fid}-msg` : undefined}
        className={cn(inputClass, error && 'border-danger/60', className)}
        {...rest}
      />
      {(error || hint) && (
        <p id={`${fid}-msg`} className={cn('text-xs', error ? 'text-danger' : 'text-fg-subtle')}>
          {error ?? hint}
        </p>
      )}
    </div>
  )
})
