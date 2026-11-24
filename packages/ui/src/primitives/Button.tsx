import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

const base =
  'inline-flex items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap select-none ' +
  'transition-[background-color,color,box-shadow,transform] duration-150 ease-calm active:scale-[0.98] ' +
  'disabled:opacity-40 disabled:pointer-events-none'

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-accent-fg hover:brightness-105',
  secondary: 'bg-surface-sunken text-fg hover:bg-surface-hover',
  ghost: 'text-fg-muted hover:text-fg hover:bg-surface-hover',
  danger: 'text-danger hover:bg-surface-hover',
}
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-base',
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; icon?: ReactNode }

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'secondary', size = 'md', icon, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={cn(base, variants[variant], sizes[size], className)} {...rest}>
      {icon}
      {children}
    </button>
  )
})

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  /** 'surface' for use inside panels, 'canvas' for use directly on the background. */
  tone?: 'surface' | 'canvas'
  size?: 'sm' | 'md'
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, tone = 'surface', size = 'md', className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-grid place-items-center rounded-full transition-[background-color,color,opacity] duration-150 ease-calm',
        size === 'md' ? 'size-9' : 'size-7',
        tone === 'surface'
          ? 'text-fg-muted hover:text-fg hover:bg-surface-hover'
          : 'text-canvas-muted hover:text-canvas bg-canvas-chip hover:bg-canvas-chip-hover backdrop-blur-md',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
})
