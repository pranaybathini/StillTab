import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { BREATH_PATTERNS, phaseAt, type BreathPatternId, type BreatheSound } from '@stilltab/core'
import { Button, Segmented, Slider, cn, useReducedMotion } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { startBreathGuide, type BreathGuide } from './breathGuide'

const SOUND_OPTIONS: { value: BreatheSound; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'tone', label: 'Tone' },
  { value: 'bells', label: 'Bells' },
  { value: 'both', label: 'Both' },
]

export function BreatheWidget() {
  const [pattern, setPattern] = useState<BreathPatternId>('box')
  const [minutes, setMinutes] = useState<'1' | '3' | '5'>('1')
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const [soundOpen, setSoundOpen] = useState(false)
  const reduced = useReducedMotion()
  const { sound, volume } = useWorkspace((s) => s.breathe)
  const patchBreathe = useWorkspace((s) => s.patchBreathe)
  const guide = useRef<BreathGuide | null>(null)

  useEffect(() => {
    if (!startedAt) return
    const t = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(t)
  }, [startedAt])

  // Closing the widget ends the session, so it must end the sound too.
  useEffect(() => () => guide.current?.stop(), [])

  const { phases } = BREATH_PATTERNS[pattern]
  const elapsed = startedAt ? (now - startedAt) / 1000 : 0
  const totalSec = Number(minutes) * 60
  const finished = startedAt !== null && elapsed >= totalSec

  useEffect(() => {
    if (finished) {
      // The guide closes itself with a chime; let it ring out rather than cutting it off.
      guide.current = null
      setStartedAt(null)
    }
  }, [finished])

  const begin = () => {
    // Starting from a click is what lets the browser play sound; it never starts on its own.
    guide.current?.stop()
    guide.current = sound === 'off' ? null : startBreathGuide({ sound, volume, phases, totalSeconds: totalSec })
    setNow(Date.now())
    setStartedAt(Date.now())
  }
  const stop = () => {
    guide.current?.stop()
    guide.current = null
    setStartedAt(null)
  }

  const current = startedAt ? phaseAt(phases, elapsed) : null
  const phase = current?.phase ?? phases[0]
  const scale = current ? phase.scale : 0.72

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="relative mx-auto grid size-32 place-items-center" aria-live="polite">
        {!reduced && (
          <>
            <span
              aria-hidden
              className="absolute inset-0 rounded-full bg-accent/15"
              style={{
                transform: `scale(${scale})`,
                transition: `transform ${startedAt ? phase.seconds : 0.6}s cubic-bezier(.45,0,.55,1)`,
              }}
            />
            <span
              aria-hidden
              className="absolute inset-4 rounded-full bg-accent/25"
              style={{
                transform: `scale(${scale})`,
                transition: `transform ${startedAt ? phase.seconds : 0.6}s cubic-bezier(.45,0,.55,1)`,
              }}
            />
          </>
        )}
        <div className="relative text-center">
          <p className="font-display text-base text-fg" style={{ fontVariationSettings: "'opsz' 36, 'SOFT' 100" }}>
            {startedAt ? phase.label : 'Ready'}
          </p>
          {current && <p className="text-xs text-fg-muted tabular-nums">{current.secondsLeft}</p>}
        </div>
      </div>

      {startedAt ? (
        <div className="grid gap-2">
          <div className="h-1 overflow-hidden rounded-full bg-line-strong">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-200"
              style={{ width: `${Math.min(100, (elapsed / totalSec) * 100)}%` }}
            />
          </div>
          <Button variant="secondary" onClick={stop}>
            Stop
          </Button>
        </div>
      ) : (
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-2">
            <Segmented
              label="Breathing pattern"
              size="sm"
              value={pattern}
              onChange={setPattern}
              options={[
                { value: 'box', label: 'Box' },
                { value: 'relax', label: '4-7-8' },
              ]}
            />
            <Segmented
              label="Duration"
              size="sm"
              value={minutes}
              onChange={setMinutes}
              options={[
                { value: '1', label: '1 min' },
                { value: '3', label: '3 min' },
                { value: '5', label: '5 min' },
              ]}
            />
          </div>
          <div className="grid gap-2 border-t border-line pt-2">
            <button
              type="button"
              aria-expanded={soundOpen}
              aria-controls="breathe-sound-panel"
              onClick={() => setSoundOpen((o) => !o)}
              className="flex items-center justify-between rounded-[10px] px-1 py-1 text-sm text-fg-muted transition-colors hover:text-fg"
            >
              <span>
                Guidance sound <span className="text-fg-subtle">· {sound === 'off' ? 'silent' : sound}</span>
              </span>
              <ChevronDown size={15} className={cn('transition-transform duration-150', soundOpen && 'rotate-180')} aria-hidden />
            </button>
            <div id="breathe-sound-panel" hidden={!soundOpen} className="grid gap-2">
              <Segmented
                label="Guidance sound"
                size="sm"
                value={sound}
                onChange={(v) => patchBreathe({ sound: v })}
                options={SOUND_OPTIONS}
              />
              {sound !== 'off' && (
                <Slider
                  label="Volume"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(v) => patchBreathe({ volume: v })}
                  format={(v) => `${Math.round(v * 100)}%`}
                />
              )}
            </div>
          </div>
          <Button variant="primary" onClick={begin}>
            Begin
          </Button>
        </div>
      )}
    </div>
  )
}
