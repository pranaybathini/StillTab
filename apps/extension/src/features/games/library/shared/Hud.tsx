import type { ReactNode } from 'react'

/** The score chips above a board. The shell already shows time, level and best; a game adds what is its own. */
export function Hud({ stats, children }: { stats?: [string, ReactNode][]; children?: ReactNode }) {
  return (
    <div className="flex w-full max-w-md flex-wrap items-center justify-center gap-2">
      {stats?.map(([k, v]) => (
        <div key={k} className="grid min-w-20 justify-items-center rounded-field bg-surface-sunken px-3 py-1.5">
          <span className="text-[11px] tracking-wide text-fg-subtle uppercase">{k}</span>
          <span className="text-lg font-semibold text-fg tabular-nums">{v}</span>
        </div>
      ))}
      {children}
    </div>
  )
}

/** A small round-pill button for in-game actions (Undo, Flag, End game). */
export function Pill({
  children,
  onClick,
  disabled,
  pressed,
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  pressed?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-sm transition-colors disabled:opacity-40 ${pressed ? 'bg-accent text-accent-fg' : 'bg-surface-sunken text-fg-muted enabled:hover:text-fg'}`}
    >
      {children}
    </button>
  )
}
