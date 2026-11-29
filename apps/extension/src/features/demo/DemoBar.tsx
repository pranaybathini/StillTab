import { useState } from 'react'
import { ArrowRight, RotateCcw, UsersRound, X } from 'lucide-react'
import { screenList } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { useProfileActions } from '@/features/profiles/useProfileActions'
import { screenActions } from '@/features/screens/screenActions'
import { restartDemo } from './demoSeed'

const STORE_URL = import.meta.env.VITE_STORE_URL || 'https://chromewebstore.google.com/'
const HIDDEN_KEY = 'stilltab:demo:bar-hidden'

const readHidden = () => {
  try {
    return window.sessionStorage.getItem(HIDDEN_KEY) === '1'
  } catch {
    return false
  }
}

const ghost =
  'inline-flex items-center gap-1.5 rounded-[10px] px-2.5 py-1.5 whitespace-nowrap text-fg-muted hover:bg-surface-hover hover:text-fg'

/**
 * Only in the online demo on the website. Puts the seeded profiles (see demoSeed.ts) right in view as one-click
 * switches, steps through the current profile's screens, and says how to get the real thing. On a phone the
 * profiles collapse into one button that opens the profile panel. Hidden for the rest of the visit once closed.
 */
export function DemoBar({ onProfiles }: { onProfiles: () => void }) {
  const [hidden, setHidden] = useState(readHidden)
  const [switching, setSwitching] = useState(false)
  const screens = useWorkspace((s) => s.screenOrder.length)
  const screenName = useWorkspace((s) => s.screenName)
  const { index, switchTo } = useProfileActions()
  if (hidden) return null
  const hide = () => {
    setHidden(true)
    try {
      window.sessionStorage.setItem(HIDDEN_KEY, '1')
    } catch {
      /* storage unavailable: hidden for this render only */
    }
  }
  // Wraps around: from the last screen, back to the first.
  const nextScreen = () => {
    const list = screenList(useWorkspace.getState())
    const i = list.findIndex((x) => x.active)
    if (i < list.length - 1) screenActions.step(1)
    else if (list.length > 1) screenActions.activate(list[0].id)
  }
  const pick = async (id: string) => {
    if (switching || id === index?.activeId) return
    setSwitching(true)
    try {
      await switchTo(id)
    } finally {
      setSwitching(false)
    }
  }
  const profiles = index?.profiles ?? []
  return (
    <div
      role="note"
      aria-label="Demo"
      className="st-surface st-anim-rise flex max-w-[calc(100vw-2*var(--st-edge))] items-center gap-0.5 p-1.5 text-sm"
    >
      {profiles.length > 1 && (
        <div role="group" aria-label="Profiles" className="hidden items-center gap-0.5 rounded-[12px] bg-surface-sunken p-0.5 md:flex">
          {profiles.map((p) => {
            const active = p.id === index?.activeId
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                disabled={switching}
                onClick={() => void pick(p.id)}
                className={cn(
                  'rounded-[10px] px-2.5 py-1 whitespace-nowrap transition-colors',
                  active ? 'bg-surface text-fg shadow-soft' : 'text-fg-muted hover:text-fg',
                )}
              >
                {p.name}
              </button>
            )
          })}
        </div>
      )}
      <button type="button" onClick={onProfiles} className={cn(ghost, 'md:hidden')} aria-label="Profiles" title="Switch profile">
        <UsersRound size={14} aria-hidden />
      </button>
      {screens > 1 && (
        <button
          type="button"
          onClick={nextScreen}
          className={ghost}
          aria-label={`Next screen (now ${screenName})`}
          title="Each screen has its own widgets and settings"
        >
          <span className="hidden sm:inline">
            Screen: <span className="text-fg">{screenName}</span>
          </span>
          <ArrowRight size={14} aria-hidden />
        </button>
      )}
      <button
        type="button"
        onClick={restartDemo}
        className={ghost}
        aria-label="Start over"
        title="Clear your changes and start the tour again"
      >
        <RotateCcw size={14} aria-hidden />
        <span className="hidden xl:inline">Start over</span>
      </button>
      <a
        href={STORE_URL}
        target="_blank"
        rel="noreferrer noopener"
        className="ml-1 rounded-[10px] bg-accent px-3 py-1.5 font-medium whitespace-nowrap text-accent-fg hover:opacity-90"
      >
        <span className="sm:hidden">Install</span>
        <span className="hidden sm:inline">Add to Chrome</span>
      </a>
      <button
        type="button"
        onClick={hide}
        aria-label="Hide this bar"
        className="grid size-8 place-items-center rounded-[10px] text-fg-muted hover:bg-surface-hover hover:text-fg"
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  )
}
