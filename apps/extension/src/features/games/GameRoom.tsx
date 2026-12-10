import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { cn, IconButton } from '@stilltab/ui'
import { GameShell, type DailyPlay } from './platform/GameShell'
import type { GameDef } from './platform/types'
import { Challenges } from './views/Challenges'
import { Explore } from './views/Explore'
import { Home } from './views/Home'
import { Stats } from './views/Stats'

const TABS = ['Home', 'Explore', 'Challenges', 'Statistics'] as const
type Tab = (typeof TABS)[number]

/** A full-screen arcade. Everything runs offline; scores, XP and progress stay on this device (and travel in backups). */
export function GameRoom({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('Home')
  const [playing, setPlaying] = useState<{ def: GameDef; daily?: DailyPlay } | null>(null)

  useEffect(() => {
    if (playing) return // the game screen handles its own Escape
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing, onClose])

  const play = (def: GameDef, daily?: DailyPlay) => setPlaying({ def, daily })

  return (
    <div
      role="dialog"
      aria-modal
      aria-label="Game room"
      className="st-anim-fade fixed inset-0 z-50 overflow-y-auto bg-[color-mix(in_oklab,var(--st-surface-strong)_94%,transparent)] backdrop-blur-2xl"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-6 sm:px-8 sm:py-8">
        {playing ? (
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <GameShell
                key={playing.def.id + (playing.daily ? 'd' : '')}
                def={playing.def}
                daily={playing.daily}
                onExit={() => setPlaying(null)}
              />
            </div>
            <IconButton label="Close games" onClick={onClose}>
              <X size={18} />
            </IconButton>
          </div>
        ) : (
          <>
            <header className="flex flex-wrap items-start gap-x-6 gap-y-4 sm:items-center">
              <div className="grid min-w-0 flex-1 sm:flex-none">
                <h1 className="font-display text-3xl leading-tight text-fg sm:text-4xl">Game room</h1>
                <p className="text-sm text-fg-muted">Short, quiet games for a break. All of them work offline.</p>
              </div>
              <div
                role="tablist"
                aria-label="Game room sections"
                className="order-last flex w-full gap-1.5 overflow-x-auto sm:order-none sm:ml-auto sm:w-auto"
              >
                {TABS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-sm transition-colors',
                      tab === t ? 'bg-fg text-surface-strong' : 'bg-surface-sunken text-fg-muted hover:text-fg',
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <IconButton label="Close games" onClick={onClose}>
                <X size={18} />
              </IconButton>
            </header>
            <div role="tabpanel" aria-label={tab} className="st-anim-fade">
              {tab === 'Home' && <Home onPlay={play} />}
              {tab === 'Explore' && <Explore onPlay={play} />}
              {tab === 'Challenges' && <Challenges onPlay={play} />}
              {tab === 'Statistics' && <Stats />}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
