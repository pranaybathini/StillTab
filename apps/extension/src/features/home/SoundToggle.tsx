import { Volume2, VolumeX } from 'lucide-react'
import { useBackground } from '@/state/selectors'
import { useWorkspace } from '@/state/store'

/** Mute and unmute a video background. Only there while a video is the background. */
export function SoundToggle() {
  const bg = useBackground()
  const on = useWorkspace((s) => s.backgroundSound)
  const set = useWorkspace((s) => s.set)
  if (bg.kind !== 'video' && bg.kind !== 'customVideo') return null
  const label = on ? 'Mute background sound' : 'Play background sound'
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      title={label}
      onClick={() => set('backgroundSound', !on)}
      className="mr-2 grid size-9 shrink-0 place-items-center rounded-full bg-black/40 text-white/90 backdrop-blur-sm transition-colors hover:bg-black/55 hover:text-white focus-visible:outline-2 focus-visible:outline-accent"
    >
      {on ? <Volume2 size={16} aria-hidden /> : <VolumeX size={16} aria-hidden />}
    </button>
  )
}
