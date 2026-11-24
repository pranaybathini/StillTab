import { useMemo } from 'react'
import { screenList } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { screenActions } from './screenActions'

/**
 * Page dots, their own element fixed at the bottom centre of the screen (never part of the dock); only with more
 * than one screen. Each dot is a button named after its screen; the name shows on hover, above the dots.
 */
export function ScreenDots({ className }: { className?: string }) {
  const parked = useWorkspace((s) => s.screens)
  const order = useWorkspace((s) => s.screenOrder)
  const activeScreenId = useWorkspace((s) => s.activeScreenId)
  const screenName = useWorkspace((s) => s.screenName)
  const list = useMemo(
    () => screenList({ screens: parked, screenOrder: order, activeScreenId, screenName }),
    [parked, order, activeScreenId, screenName],
  )
  if (list.length < 2) return null
  return (
    <nav
      aria-label="Screens"
      className={cn(
        'fixed bottom-[calc(var(--st-edge)/2-10px)] left-1/2 z-20 flex -translate-x-1/2 items-center rounded-full px-1',
        className,
      )}
    >
      {list.map((s) => (
        <button
          key={s.id}
          type="button"
          aria-label={`${s.name}${s.active ? ' (current screen)' : ''}`}
          aria-current={s.active ? 'true' : undefined}
          onClick={() => screenActions.activate(s.id)}
          className="group relative grid h-5 w-5 place-items-center"
        >
          <span
            className={cn(
              'st-canvas-text block h-1.5 rounded-full transition-[width,background-color,transform] duration-300 ease-calm group-active:scale-90 motion-reduce:transition-none',
              s.active ? 'w-4 bg-canvas' : 'w-1.5 bg-canvas-subtle group-hover:scale-125 group-hover:bg-canvas-muted',
            )}
          />
          <span
            aria-hidden
            className={cn(
              'pointer-events-none absolute z-10 rounded-full bg-canvas-chip px-2.5 py-1 text-xs whitespace-nowrap text-canvas opacity-0 shadow-[inset_0_0_0_1px_var(--st-canvas-line)] backdrop-blur-xl transition-[opacity,transform] duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none',
              'bottom-full mb-3 translate-y-1',
            )}
          >
            {s.name}
          </span>
        </button>
      ))}
    </nav>
  )
}
