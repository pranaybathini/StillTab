import {
  CORNERS,
  type Corner,
  type CornerAction,
  type DockAlign,
  type DockPosition,
  type IdleMode,
  type Layout,
  type SearchEngine,
} from '@stilltab/core'
import { cn, Segmented, Select, Switch, TextField } from '@stilltab/ui'
import { ENGINES } from '@/features/home/Search'
import { hasBrowserSearch } from '@/shared/platform/search'
import { useWorkspace } from '@/state/store'
import { Section } from '../Section'

const LAYOUTS: { value: Layout; label: string; description: string }[] = [
  { value: 'centered', label: 'Centred', description: 'Everything in one calm column' },
  { value: 'anchored', label: 'Anchored', description: 'Set low and left, the photo leads' },
  {
    value: 'quiet',
    label: 'Quiet',
    description: 'Keep the clock and dock over your background. Drag the clock anywhere or click it to reopen Layout',
  },
]

const CORNER_LABELS: Record<Corner, string> = {
  topLeft: 'Top left',
  topRight: 'Top right',
  bottomLeft: 'Bottom left',
  bottomRight: 'Bottom right',
}
const CORNER_ACTION_OPTIONS: { value: CornerAction; label: string }[] = [
  { value: 'none', label: 'Nothing' },
  { value: 'studio', label: 'Open Customise' },
  { value: 'search', label: 'Focus search' },
  { value: 'focus-start', label: 'Start focus session' },
  { value: 'toggle-quiet', label: 'Hide / show the page' },
  { value: 'screensaver', label: 'Screensaver' },
]
const IDLE_PRESETS = [0, 1, 2, 5, 10, 15, 30, 60]

function LayoutPreview({ layout }: { layout: Layout }) {
  return (
    <svg viewBox="0 0 80 50" className="w-full" aria-hidden>
      <rect width="80" height="50" rx="5" fill="var(--st-surface-sunken)" />
      {layout === 'centered' && (
        <>
          <rect x="28" y="12" width="24" height="9" rx="2" fill="var(--st-fg-muted)" />
          <rect x="22" y="25" width="36" height="4" rx="2" fill="var(--st-fg-subtle)" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={29 + i * 6} y="33" width="4" height="4" rx="1" fill="var(--st-fg-subtle)" />
          ))}
        </>
      )}
      {layout === 'anchored' && (
        <>
          <rect x="7" y="22" width="24" height="9" rx="2" fill="var(--st-fg-muted)" />
          <rect x="7" y="34" width="30" height="4" rx="2" fill="var(--st-fg-subtle)" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={7 + i * 6} y="41" width="4" height="4" rx="1" fill="var(--st-fg-subtle)" />
          ))}
        </>
      )}
      {layout === 'quiet' && <rect x="31" y="21" width="18" height="7" rx="2" fill="var(--st-fg-subtle)" opacity="0.8" />}
    </svg>
  )
}

export function LayoutTab() {
  const s = useWorkspace()
  const dockKey = s.layout === 'quiet' ? 'quietDock' : 'dock'
  const dock = s[dockKey]
  const minutes = IDLE_PRESETS.includes(s.idle.minutes) ? IDLE_PRESETS : [...IDLE_PRESETS, s.idle.minutes].sort((a, b) => a - b)
  return (
    <>
      <Section title="Composition">
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Layout">
          {LAYOUTS.map((l) => (
            <button
              key={l.value}
              type="button"
              role="radio"
              aria-checked={s.layout === l.value}
              onClick={() => s.set('layout', l.value)}
              title={l.description}
              className={cn(
                'grid gap-2 rounded-[14px] p-2 pb-2.5 text-center transition-[background-color,box-shadow]',
                s.layout === l.value ? 'bg-surface-hover shadow-[inset_0_0_0_1.5px_var(--st-accent)]' : 'hover:bg-surface-sunken',
              )}
            >
              <LayoutPreview layout={l.value} />
              <span className={cn('text-xs', s.layout === l.value ? 'text-fg' : 'text-fg-muted')}>{l.label}</span>
            </button>
          ))}
        </div>
        <p className="text-sm text-fg-subtle">{LAYOUTS.find((l) => l.value === s.layout)?.description}.</p>
      </Section>
      {s.layout === 'quiet' && (
        <Section title="Quiet page" hint="What shows over your background, besides the dock.">
          <div className="grid">
            <Switch label="Time" checked={s.quietShowClock} onChange={(v) => s.set('quietShowClock', v)} />
            <Switch
              label="Focus sounds"
              description="Play, pause and switch sounds"
              checked={s.quietSoundButton}
              onChange={(v) => s.set('quietSoundButton', v)}
            />
          </div>
        </Section>
      )}
      <Section
        title="On the page"
        hint={
          s.layout === 'quiet'
            ? 'These settings apply when you switch back to Centred or Anchored.'
            : 'Applies to this screen only. Each screen keeps its own.'
        }
      >
        <div className="grid">
          <Switch label="Clock" checked={s.showClock} onChange={(v) => s.set('showClock', v)} />
          <Switch label="Date" checked={s.showDate} onChange={(v) => s.set('showDate', v)} />
          <Switch label="Greeting" checked={s.showGreeting} onChange={(v) => s.set('showGreeting', v)} />
          <Switch label="Search" checked={s.showSearch} onChange={(v) => s.set('showSearch', v)} />
          <Switch label="Shortcuts" checked={s.showShortcuts} onChange={(v) => s.set('showShortcuts', v)} />
          {s.showShortcuts && (
            <div className="grid gap-2 py-2 pl-3">
              <label className="grid gap-1.5 text-sm text-fg-muted">
                <span className="flex justify-between">
                  <span>Shortcut tile opacity</span>
                  <span>{Math.round(s.shortcutOpacity * 100)}%</span>
                </span>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.01"
                  value={s.shortcutOpacity}
                  aria-label="Shortcut tile opacity"
                  onChange={(e) => s.set('shortcutOpacity', Number(e.target.value))}
                />
              </label>
              <label className="flex items-center justify-between text-sm text-fg-muted">
                <span>Shortcut tile colour</span>
                <input
                  type="color"
                  value={s.shortcutColor}
                  aria-label="Shortcut tile colour"
                  onChange={(e) => s.set('shortcutColor', e.target.value)}
                  className="size-8 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
              <Switch label="Show Add shortcut tile" checked={s.showShortcutAdd} onChange={(v) => s.set('showShortcutAdd', v)} />
            </div>
          )}
          <Switch label="Quote" checked={s.showQuote} onChange={(v) => s.set('showQuote', v)} />
          {s.showQuote && <Switch label="Quote author" checked={s.showAuthor} onChange={(v) => s.set('showAuthor', v)} />}
          <Switch
            label="Keep widgets clear of the clock"
            description="Off: widgets can go anywhere, even over the clock, search and shortcuts"
            checked={s.keepClockClear}
            onChange={(v) => s.set('keepClockClear', v)}
          />
        </div>
        <TextField
          label="Your name"
          value={s.name}
          placeholder="Used in the greeting"
          onChange={(e) => s.set('name', e.target.value)}
          maxLength={24}
        />
      </Section>
      <Section
        title="Dock"
        hint={
          s.layout === 'quiet'
            ? 'Quiet shows only Search and Settings. Where they sit applies to Quiet only.'
            : 'Where the dock and its buttons sit.'
        }
      >
        {s.layout !== 'quiet' && (
          <Switch
            label="Show only Search and Settings"
            description="Hide the other dock buttons and screen dots."
            checked={dock.minimal ?? false}
            onChange={(minimal) => s.set(dockKey, { ...dock, minimal })}
          />
        )}
        {s.layout !== 'quiet' && !dock.minimal && (
          <Switch label="Show Game Room button" checked={s.showGameRoom} onChange={(v) => s.set('showGameRoom', v)} />
        )}
        <Segmented<DockPosition>
          label="Dock position"
          size="sm"
          value={dock.position}
          onChange={(v) => s.set(dockKey, { ...dock, position: v })}
          options={[
            { value: 'bottom', label: 'Bottom' },
            { value: 'top', label: 'Top' },
          ]}
        />
        <Segmented<DockAlign>
          label="Dock alignment"
          size="sm"
          value={dock.align}
          onChange={(v) => s.set(dockKey, { ...dock, align: v })}
          options={[
            { value: 'left', label: 'Left' },
            { value: 'center', label: 'Centre' },
            { value: 'right', label: 'Right' },
          ]}
        />
        <Switch label="Hide until I move to the edge" checked={dock.autoHide} onChange={(v) => s.set(dockKey, { ...dock, autoHide: v })} />
      </Section>
      <Section title="Hot corners" hint="Rest the pointer in a corner for a moment.">
        <div className="grid gap-3">
          {CORNERS.map((c) => (
            <Select<CornerAction>
              key={c}
              label={CORNER_LABELS[c]}
              value={s.hotCorners[c]}
              onChange={(v) => s.set('hotCorners', { ...s.hotCorners, [c]: v })}
              options={CORNER_ACTION_OPTIONS}
            />
          ))}
        </div>
      </Section>
      <Section
        title="When idle"
        hint="After a while without touching the keyboard or pointer, the page turns calm. Any input brings it back."
      >
        <Select<string>
          label="Go calm after"
          value={String(s.idle.minutes)}
          onChange={(v) => s.set('idle', { ...s.idle, minutes: Number(v) })}
          options={minutes.map((m) => ({ value: String(m), label: m === 0 ? 'Never' : m === 1 ? '1 minute' : `${m} minutes` }))}
        />
        {s.idle.minutes > 0 && (
          <Segmented<IdleMode>
            label="Idle style"
            size="sm"
            value={s.idle.mode}
            onChange={(v) => s.set('idle', { ...s.idle, mode: v })}
            options={[
              { value: 'quiet', label: 'Quiet' },
              { value: 'screensaver', label: 'Screensaver' },
            ]}
          />
        )}
        {s.idle.minutes > 0 && (
          <p className="text-sm text-fg-subtle">
            {s.idle.mode === 'screensaver'
              ? 'Dims the photo and shows a large clock that drifts slowly.'
              : 'Shows only the time and background until you return.'}
          </p>
        )}
      </Section>
      {!hasBrowserSearch() && (
        <Section title="Search with">
          <Segmented<SearchEngine>
            label="Search engine"
            size="sm"
            value={s.searchEngine}
            onChange={(v) => s.set('searchEngine', v)}
            options={(Object.keys(ENGINES) as SearchEngine[]).map((k) => ({ value: k, label: ENGINES[k].label }))}
          />
        </Section>
      )}
    </>
  )
}
