import { RotateCcw } from 'lucide-react'
import { Button } from '@stilltab/ui'

/** Score chips and a New game button, shared by every game. */
export function GameBar({
  stats,
  onNew,
  newLabel = 'New game',
  children,
}: {
  stats: [string, number | string][]
  onNew: () => void
  newLabel?: string
  children?: React.ReactNode
}) {
  return (
    <div className="flex w-full max-w-md flex-wrap items-center justify-center gap-2">
      {stats.map(([k, v]) => (
        <div key={k} className="grid min-w-20 justify-items-center rounded-field bg-surface-sunken px-3 py-1.5">
          <span className="text-[11px] tracking-wide text-fg-subtle uppercase">{k}</span>
          <span className="text-lg font-semibold text-fg tabular-nums">{v}</span>
        </div>
      ))}
      {children}
      <Button variant="secondary" size="sm" icon={<RotateCcw size={14} />} onClick={onNew}>
        {newLabel}
      </Button>
    </div>
  )
}
