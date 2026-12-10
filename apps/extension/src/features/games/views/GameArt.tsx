import { arcade } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameDef } from '../platform/types'
import { CATEGORY_HUE } from './icons'

/** A game's picture: its real board render when it has one, otherwise its icon on its category's wash. */
export function GameArt({ def, className, big = false }: { def: GameDef; className?: string; big?: boolean }) {
  const meta = arcade.gameMeta(def.id)
  const hue = CATEGORY_HUE[meta?.category ?? 'logic']
  const Icon = def.icon
  return (
    <div
      aria-hidden
      className={cn('relative grid place-items-center overflow-hidden', className)}
      style={{
        background: `radial-gradient(120% 120% at 20% 0%, color-mix(in oklab, ${hue} 38%, transparent), transparent 62%), color-mix(in oklab, var(--st-surface-sunken) 85%, transparent)`,
      }}
    >
      {def.Preview ? (
        // An absolutely placed box has a definite height, so the square preview inside it sizes reliably.
        <div className={cn('absolute inset-0 flex items-center justify-center', big ? 'p-6' : 'p-3')}>
          <div className="aspect-square h-full max-w-full opacity-90">
            <def.Preview />
          </div>
        </div>
      ) : (
        <Icon size={big ? 64 : 34} strokeWidth={1.4} className="text-fg/80" />
      )}
    </div>
  )
}
