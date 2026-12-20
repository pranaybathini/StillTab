import { Pause, Play, SkipForward } from 'lucide-react'
import { ambience } from '@/features/widgets/focus/ambience'
import { SOUNDS } from '@/features/widgets/focus/sounds'
import { useAmbience } from '@/features/widgets/focus/useAmbience'
import { useWorkspace } from '@/state/store'

const BUTTON =
  'grid size-9 place-items-center rounded-full text-canvas-muted transition-colors hover:bg-canvas-chip-hover hover:text-canvas focus-visible:outline-2 focus-visible:outline-accent'

/** Focus sounds on the Quiet page: play or pause, and step through every sound. Rain to begin with. */
export function QuietSound() {
  const chosen = useWorkspace((s) => s.quietSound)
  const volume = useWorkspace((s) => s.focus.volume)
  const set = useWorkspace((s) => s.set)
  const playing = useAmbience()
  const at = Math.max(
    0,
    SOUNDS.findIndex((s) => s.id === (playing ?? chosen)),
  )
  const sound = SOUNDS[at]
  const next = SOUNDS[(at + 1) % SOUNDS.length]
  const play = (id: typeof chosen) => {
    ambience.setVolume(volume)
    ambience.play(id)
  }
  return (
    <div
      role="group"
      aria-label="Focus sounds"
      className="st-glass-bar st-canvas-text pointer-events-auto flex items-center gap-1 rounded-full p-1"
    >
      <button
        type="button"
        aria-label={playing ? 'Pause sound' : `Play ${sound.label}`}
        title={playing ? 'Pause' : 'Play'}
        className={BUTTON}
        onClick={() => (playing ? ambience.stop() : play(sound.id))}
      >
        {playing ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}
      </button>
      <span aria-live="polite" className="flex items-center gap-1.5 px-1 text-sm text-canvas">
        <sound.icon size={15} aria-hidden />
        {sound.label}
      </span>
      <button
        type="button"
        aria-label={`Next sound: ${next.label}`}
        title={`Next: ${next.label}`}
        className={BUTTON}
        onClick={() => {
          set('quietSound', next.id)
          if (playing) play(next.id)
        }}
      >
        <SkipForward size={15} aria-hidden />
      </button>
    </div>
  )
}
