import { useRef } from 'react'
import { CloudSun, LoaderCircle, X } from 'lucide-react'
import { cn, IconButton, useDismiss } from '@stilltab/ui'
import { describe } from '@/features/widgets/weather/weatherApi'
import { NextEventChip } from '@/features/widgets/calendar/NextEventChip'
import { useWorkspace } from '@/state/store'
import { WidgetFrame } from '@/features/widgets/shell/WidgetFrame'

type Props = { weatherOpen: boolean; setWeatherOpen: (v: boolean) => void }

export function TopBar({ weatherOpen, setWeatherOpen }: Props) {
  const weatherOn = useWorkspace((s) => s.enabled.includes('weather'))
  const weather = useWorkspace((s) => s.weather)
  const hintDismissed = useWorkspace((s) => s.hintDismissed)
  const set = useWorkspace((s) => s.set)
  const weatherRef = useRef<HTMLDivElement>(null)
  useDismiss(weatherRef, () => setWeatherOpen(false), weatherOpen)

  const d = weather.data
  const Icon = d ? describe(d.code, d.isDay).icon : CloudSun

  return (
    <div className="flex items-start gap-2">
      <NextEventChip />
      {weatherOn && (
        <div ref={weatherRef} className="relative">
          <button
            type="button"
            aria-expanded={weatherOpen}
            onClick={() => setWeatherOpen(!weatherOpen)}
            className={cn(
              'st-canvas-text flex h-9 items-center gap-2 rounded-full px-3 text-sm text-canvas-muted transition-colors hover:bg-canvas-chip hover:text-canvas',
              weatherOpen && 'bg-canvas-chip text-canvas',
            )}
          >
            {weather.locate === 'pending' && !d ? (
              <LoaderCircle size={15} className="animate-spin" aria-hidden />
            ) : (
              <Icon size={16} strokeWidth={1.7} aria-hidden />
            )}
            {d ? (
              <span className="font-medium text-canvas">{d.temp}°</span>
            ) : (
              <span>{weather.locate === 'pending' ? 'Locating' : 'Weather'}</span>
            )}
            {weather.place && <span className="hidden max-w-[12rem] truncate sm:inline">{weather.place.name}</span>}
          </button>
          {weatherOpen && (
            <div className="st-anim-rise absolute top-[calc(100%+10px)] right-0 z-30 w-[min(21rem,calc(100vw-2*var(--st-edge)))] origin-top-right">
              <WidgetFrame id="weather" variant="sheet" onClose={() => setWeatherOpen(false)} className="st-surface-solid" />
            </div>
          )}
        </div>
      )}
      <div className="relative">
        {!hintDismissed && !weatherOpen && (
          <div
            role="note"
            className="st-surface st-surface-solid st-anim-rise absolute top-[calc(2.25rem+10px)] right-0 z-20 flex w-[min(15rem,calc(100vw-2*var(--st-edge)))] items-start gap-2 p-3 pr-2"
          >
            <p className="text-sm text-fg-muted">
              <span className="text-fg">Make this tab yours.</span> Use the sliders button in the dock to change the photo, the clock and
              more.
            </p>
            <IconButton size="sm" label="Dismiss" onClick={() => set('hintDismissed', true)} className="shrink-0">
              <X size={14} />
            </IconButton>
          </div>
        )}
      </div>
    </div>
  )
}
