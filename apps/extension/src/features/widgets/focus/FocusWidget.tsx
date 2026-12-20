import { useEffect, useRef, useState, useCallback } from 'react'
import { ChevronDown, Minus, Pause, Play, Plus, RotateCcw, SkipForward, Volume1, Volume2 } from 'lucide-react'
import { dayKey, focus as focusRules, formatDuration, parseMinutes, type FocusMode } from '@stilltab/core'
import { Button, IconButton, Segmented, Select, Switch, cn } from '@stilltab/ui'
import { requestNotifications } from '@/shared/platform/notifications'
import { useWorkspace } from '@/state/store'
import { ambience } from './ambience'
import { SOUNDS } from './sounds'
import { useAmbience } from './useAmbience'
import { useFocusRemaining } from './useFocusRemaining'

const MODES: { value: FocusMode; label: string }[] = [
  { value: 'focus', label: 'Focus' },
  { value: 'short', label: 'Short break' },
  { value: 'long', label: 'Long break' },
]

/** The big time readout. Hover for −/+, click to type a time, scroll to nudge. */
function TimeReadout({ remaining, status, label }: { remaining: number; status: string; label: string }) {
  const setMinutes = useWorkspace((s) => s.setFocusMinutes)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const minutes = remaining / 60_000

  useEffect(() => {
    if (editing) inputRef.current?.select()
  }, [editing])

  const nudge = (d: number) => setMinutes(Math.max(1, Math.round(minutes) + d))
  // Listened to directly: React's wheel handler is passive, so it cannot stop the widget or page scrolling as well.
  const step = useRef(nudge)
  step.current = nudge
  const timeRef = useCallback((el: HTMLButtonElement | null) => {
    if (!el) return
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      e.stopPropagation()
      if (e.deltaY) step.current(e.deltaY < 0 ? 1 : -1)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])
  const commit = () => {
    const m = parseMinutes(draft)
    if (m && m > 0) setMinutes(m)
    setEditing(false)
  }

  return (
    <div className="grid justify-items-center">
      {editing ? (
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') setEditing(false)
          }}
          inputMode="numeric"
          aria-label="Minutes, or minutes:seconds"
          className="w-[4.4ch] rounded-[10px] bg-surface-sunken text-center font-display text-[1.9rem] leading-none text-fg tabular-nums outline-none focus:shadow-[inset_0_0_0_1.5px_var(--st-accent)]"
          style={{ fontVariationSettings: "'opsz' 72, 'SOFT' 100", fontWeight: 350 }}
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            setDraft(String(Math.round(minutes)))
            setEditing(true)
          }}
          ref={timeRef}
          title="Set the time"
          className="rounded-[10px] px-1 font-display text-[2rem] leading-none text-fg tabular-nums decoration-fg-subtle decoration-dotted underline-offset-[6px] hover:underline"
          style={{ fontVariationSettings: "'opsz' 72, 'SOFT' 100", fontWeight: 350 }}
          aria-label={`${formatDuration(remaining)} ${status === 'idle' ? '' : 'left'}. Select to change.`}
        >
          {formatDuration(remaining)}
        </button>
      )}
      <span className="mt-1 text-xs text-fg-subtle">{label}</span>
    </div>
  )
}

/** Nudge buttons sit beside the ring, shown on hover or focus. */
function Nudge({ dir }: { dir: 1 | -1 }) {
  const setMinutes = useWorkspace((s) => s.setFocusMinutes)
  const remaining = useFocusRemaining()
  return (
    <IconButton
      size="sm"
      label={dir > 0 ? 'One minute more' : 'One minute less'}
      onClick={() => setMinutes(Math.max(1, Math.round(remaining / 60_000) + dir))}
      className="opacity-0 transition-opacity group-hover/ring:opacity-100 focus-visible:opacity-100"
    >
      {dir > 0 ? <Plus size={13} /> : <Minus size={13} />}
    </IconButton>
  )
}

function Sounds() {
  const sound = useWorkspace((s) => s.focus.sound)
  const volume = useWorkspace((s) => s.focus.volume)
  const withFocus = useWorkspace((s) => s.focus.soundWithFocus)
  const patch = useWorkspace((s) => s.patchFocus)
  const playing = useAmbience()
  const [open, setOpen] = useState(false)

  useEffect(() => ambience.setVolume(volume), [volume])

  return (
    <div className="grid gap-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="focus-sound-panel"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center justify-between rounded-[10px] px-1 py-1 text-sm text-fg-muted transition-colors hover:text-fg"
      >
        <span>
          Sound{' '}
          <span className="text-fg-subtle">
            · {playing ? `${SOUNDS.find((s) => s.id === playing)?.label.toLowerCase()} playing` : 'off'}
          </span>
        </span>
        <ChevronDown size={15} className={cn('transition-transform duration-150', open && 'rotate-180')} aria-hidden />
      </button>
      <div id="focus-sound-panel" hidden={!open} className="grid gap-3">
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Ambient sound">
          {SOUNDS.map((s) => {
            const on = playing === s.id
            const chosen = sound === s.id
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  if (on) {
                    ambience.stop()
                  } else {
                    ambience.setVolume(volume)
                    ambience.play(s.id)
                    patch({ sound: s.id })
                  }
                }}
                className={cn(
                  'flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-[10px] px-2 text-sm transition-colors duration-150',
                  on
                    ? 'bg-accent text-accent-fg'
                    : chosen
                      ? 'bg-surface-hover text-fg'
                      : 'bg-surface-sunken text-fg-muted hover:bg-surface-hover hover:text-fg',
                )}
              >
                <s.icon size={15} strokeWidth={1.8} className="shrink-0" />
                <span className="truncate">{s.label}</span>
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-3">
          <Volume1 size={15} className="shrink-0 text-fg-subtle" aria-hidden />
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={volume}
            onChange={(e) => patch({ volume: Number(e.target.value) })}
            aria-label="Volume"
            className="st-range flex-1"
            style={{ ['--pct' as string]: `${volume * 100}%` }}
          />
          <Volume2 size={15} className="shrink-0 text-fg-subtle" aria-hidden />
        </div>
        <Switch
          label="Play with the timer"
          description="Starts and stops with your sessions"
          checked={withFocus}
          onChange={(v) => patch({ soundWithFocus: v })}
        />
      </div>
    </div>
  )
}

export function FocusWidget() {
  const focus = useWorkspace((s) => s.focus)
  const tasks = useWorkspace((s) => s.tasks)
  const start = useWorkspace((s) => s.startFocus)
  const pause = useWorkspace((s) => s.pauseFocus)
  const resume = useWorkspace((s) => s.resumeFocus)
  const reset = useWorkspace((s) => s.resetFocus)
  const complete = useWorkspace((s) => s.completeFocus)
  const setMode = useWorkspace((s) => s.setFocusMode)
  const setTask = useWorkspace((s) => s.setFocusTask)
  const remaining = useFocusRemaining()
  const notifyAsked = useWorkspace((s) => s.notifyAsked)
  const setWorkspace = useWorkspace((s) => s.set)

  // Must run synchronously inside the click so the browser accepts the permission prompt.
  const askForNotifications = () => {
    void requestNotifications(notifyAsked).then((r) => r.asked !== notifyAsked && setWorkspace('notifyAsked', r.asked))
  }

  const total = focus.status === 'idle' ? focus.durations[focus.mode] * 60_000 : (focus.plannedMs ?? focus.durations[focus.mode] * 60_000)
  const progress = Math.min(1, Math.max(0, 1 - remaining / total))
  const today = focus.history[dayKey()] ?? 0
  const stats = focusRules.stats(focus.history)
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - index))
    return { key: dayKey(date), label: date.toLocaleDateString(undefined, { weekday: 'narrow' }), count: focus.history[dayKey(date)] ?? 0 }
  })
  const weekPeak = Math.max(1, ...weekDays.map((day) => day.count))
  const openTasks = tasks.filter((t) => !t.done)

  // Sound follows the timer when the user has asked for that.
  const startSound = () => {
    if (focus.soundWithFocus && focus.sound) {
      ambience.setVolume(focus.volume)
      ambience.play(focus.sound)
    }
  }
  const stopSound = () => focus.soundWithFocus && ambience.stop()

  const R = 70
  const C = 2 * Math.PI * R

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <Segmented label="Session type" size="sm" value={focus.mode} onChange={(m) => (setMode(m), stopSound())} options={MODES} />

      <div className="group/ring flex items-center justify-center gap-2">
        <Nudge dir={-1} />
        <div className="relative grid size-[8.25rem] place-items-center">
          <svg viewBox="0 0 160 160" className="pointer-events-none absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="80" cy="80" r={R} fill="none" stroke="var(--st-line-strong)" strokeWidth="2" />
            <circle
              cx="80"
              cy="80"
              r={R}
              fill="none"
              stroke="var(--st-accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - progress)}
              style={{ transition: 'stroke-dashoffset 1s linear' }}
            />
          </svg>
          <TimeReadout
            remaining={remaining}
            status={focus.status}
            label={
              focus.status === 'paused'
                ? 'Paused'
                : focus.status === 'running'
                  ? focus.mode === 'focus'
                    ? 'Focusing'
                    : 'On a break'
                  : 'Ready'
            }
          />
        </div>
        <Nudge dir={1} />
      </div>

      <div className="flex items-center justify-center gap-2">
        <IconButton label="Reset" onClick={() => (reset(), stopSound())} disabled={focus.status === 'idle'} className="disabled:opacity-30">
          <RotateCcw size={16} />
        </IconButton>
        {focus.status === 'running' ? (
          <Button variant="primary" className="w-28" onClick={() => (pause(), stopSound())} icon={<Pause size={16} />}>
            Pause
          </Button>
        ) : (
          <Button
            variant="primary"
            className="w-28"
            onClick={() => {
              if (focus.status === 'paused') resume()
              else start()
              startSound()
              askForNotifications()
            }}
            icon={<Play size={16} />}
          >
            {focus.status === 'paused' ? 'Resume' : 'Start'}
          </Button>
        )}
        <IconButton label="Skip to next" onClick={() => (complete(), stopSound())}>
          <SkipForward size={16} />
        </IconButton>
      </div>

      {focus.mode === 'focus' && openTasks.length > 0 && (
        <Select
          label="Working on"
          hideLabel
          size="sm"
          placeholder="Working on…"
          value={focus.taskId ?? 'none'}
          onChange={(v) => setTask(v === 'none' ? undefined : v)}
          options={[
            { value: 'none', label: 'Working on: nothing in particular' },
            ...openTasks.map((t) => ({ value: t.id, label: t.title })),
          ]}
        />
      )}

      <div className="grid gap-2 border-t border-line pt-2">
        <Sounds />
        <p className="px-1 text-xs text-fg-subtle">
          {today === 0 ? 'No sessions yet today' : `${today} ${today === 1 ? 'session' : 'sessions'} completed today`}
          {stats.week > today && ` · ${stats.week} this week`}
          {stats.streak > 1 && ` · ${stats.streak}-day streak`}
        </p>
        <div className="grid grid-cols-7 gap-1" role="img" aria-label={`Focus sessions over the last seven days. ${stats.week} this week.`}>
          {weekDays.map((day) => (
            <div
              key={day.key}
              className="grid justify-items-center gap-1"
              title={`${day.count} ${day.count === 1 ? 'session' : 'sessions'}`}
            >
              <span className="flex h-8 w-full items-end justify-center rounded-sm bg-surface-sunken">
                <span
                  className="w-full rounded-sm bg-accent"
                  style={{ height: `${Math.max(day.count ? 18 : 0, (day.count / weekPeak) * 100)}%` }}
                />
              </span>
              <span className="text-[10px] text-fg-subtle">{day.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
