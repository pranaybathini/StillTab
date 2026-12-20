import { Check, Monitor, Moon, Sun } from 'lucide-react'
import type { Accent, AnalogHands, AnalogStyle, Appearance, ClockFace, ClockFont, QuoteMode, WidgetStyle } from '@stilltab/core'
import { cn, Segmented, Slider, Switch } from '@stilltab/ui'
import { useResolvedAppearance } from '@/state/selectors'
import { useWorkspace } from '@/state/store'
import { Section } from '../Section'

const ACCENTS: { value: Accent; label: string; dark: string; light: string }[] = [
  { value: 'lichen', label: 'Lichen', dark: '#b5cf8f', light: '#4a6a3c' },
  { value: 'tide', label: 'Tide', dark: '#8ec5d8', light: '#2f6577' },
  { value: 'dune', label: 'Dune', dark: '#e9c584', light: '#85621f' },
  { value: 'heather', label: 'Heather', dark: '#d4a6d6', light: '#74497a' },
  { value: 'mist', label: 'Mist', dark: '#e6e7e3', light: '#2a302d' },
]

/** One click sets the panels, accent and clock font together; widget style is its own choice and is left alone. */
const THEMES: { name: string; appearance: Appearance; accent: Accent; clockFont: ClockFont; swatch: string }[] = [
  {
    name: 'Calm',
    appearance: 'dark',
    accent: 'lichen',
    clockFont: 'soft',
    swatch: 'linear-gradient(135deg,#2b3a34,#b5cf8f)',
  },
  {
    name: 'Paper',
    appearance: 'light',
    accent: 'dune',
    clockFont: 'editorial',
    swatch: 'linear-gradient(135deg,#f4efe4,#85621f)',
  },
  {
    name: 'Midnight',
    appearance: 'dark',
    accent: 'tide',
    clockFont: 'geometric',
    swatch: 'linear-gradient(135deg,#0b1726,#8ec5d8)',
  },
  {
    name: 'Bloom',
    appearance: 'dark',
    accent: 'heather',
    clockFont: 'display',
    swatch: 'linear-gradient(135deg,#2a1f33,#d4a6d6)',
  },
  {
    name: 'Mono',
    appearance: 'auto',
    accent: 'mist',
    clockFont: 'mono',
    swatch: 'linear-gradient(135deg,#1c1f1e,#e6e7e3)',
  },
]

const CLOCK_FONTS: { value: ClockFont; label: string; family: string; variation: string; weight: number }[] = [
  {
    value: 'system',
    label: 'System',
    family: '-apple-system, BlinkMacSystemFont, system-ui, sans-serif',
    variation: 'normal',
    weight: 300,
  },
  { value: 'soft', label: 'Soft', family: 'var(--st-font-display)', variation: "'opsz' 144, 'SOFT' 100", weight: 300 },
  { value: 'editorial', label: 'Editorial', family: "'Bodoni Moda Variable', serif", variation: "'opsz' 96", weight: 420 },
  { value: 'rounded', label: 'Rounded', family: "'Nunito Variable', sans-serif", variation: 'normal', weight: 300 },
  { value: 'geometric', label: 'Geometric', family: "'Outfit Variable', sans-serif", variation: 'normal', weight: 200 },
  { value: 'condensed', label: 'Condensed', family: "'Oswald Variable', sans-serif", variation: 'normal', weight: 300 },
  { value: 'mono', label: 'Mono', family: "'DM Mono', monospace", variation: 'normal', weight: 300 },
  { value: 'display', label: 'Display', family: "'Playfair Display Variable', serif", variation: 'normal', weight: 400 },
]

export function AppearanceTab() {
  const appearance = useWorkspace((s) => s.appearance)
  const accent = useWorkspace((s) => s.accent)
  const clockFont = useWorkspace((s) => s.clockFont)
  const hour12 = useWorkspace((s) => s.hour12)
  const clockFace = useWorkspace((s) => s.clockFace)
  const analogStyle = useWorkspace((s) => s.analogStyle)
  const analogHands = useWorkspace((s) => s.analogHands)
  const analogSeconds = useWorkspace((s) => s.analogSeconds)
  const analogSweep = useWorkspace((s) => s.analogSweep)
  const quoteMode = useWorkspace((s) => s.quoteMode)
  const set = useWorkspace((s) => s.set)
  const widgetStyle = useWorkspace((s) => s.widgetStyle)
  const glassOpacity = useWorkspace((s) => s.glassOpacity)
  const barOpacity = useWorkspace((s) => s.barOpacity)
  const glassEffects = useWorkspace((s) => s.glassEffects)
  const shortcutOpacity = useWorkspace((s) => s.shortcutOpacity)
  const shortcutColor = useWorkspace((s) => s.shortcutColor)
  const resolved = useResolvedAppearance()
  const current = THEMES.find((t) => t.appearance === appearance && t.accent === accent && t.clockFont === clockFont)

  return (
    <>
      <Section title="Theme" hint="Sets the panels, accent and clock font together. Fine-tune each below.">
        <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Theme">
          {THEMES.map((t) => (
            <button
              key={t.name}
              type="button"
              role="radio"
              aria-checked={current === t}
              onClick={() => {
                set('appearance', t.appearance)
                set('accent', t.accent)
                set('clockFont', t.clockFont)
              }}
              className={cn(
                'grid justify-items-center gap-2 rounded-[14px] py-3 transition-colors',
                current === t ? 'bg-surface-hover' : 'hover:bg-surface-sunken',
              )}
            >
              <span
                className={cn(
                  'size-9 rounded-full shadow-[inset_0_0_0_1px_var(--st-line)]',
                  current === t && 'ring-2 ring-accent ring-offset-2 ring-offset-surface',
                )}
                style={{ background: t.swatch }}
              />
              <span className={cn('text-xs', current === t ? 'text-fg' : 'text-fg-muted')}>{t.name}</span>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Glass" hint="Lower the tint to show more of your wallpaper.">
        <Switch
          label="Glass effect"
          description="Off: no blur or shine, only thin outlines"
          checked={glassEffects}
          onChange={(v) => set('glassEffects', v)}
        />
        <Slider
          label="Search and dock opacity"
          min={0}
          max={1}
          step={0.01}
          value={barOpacity}
          onChange={(v) => set('barOpacity', v)}
          format={(v) => `${Math.round(v * 100)}%`}
        />
        <Slider
          label="Shortcut tile opacity"
          min={0.1}
          max={1}
          step={0.01}
          value={shortcutOpacity}
          onChange={(v) => set('shortcutOpacity', v)}
          format={(v) => `${Math.round(v * 100)}%`}
        />
        <label className="flex items-center justify-between text-base text-fg">
          Shortcut tile colour
          <input
            type="color"
            value={shortcutColor}
            onChange={(e) => set('shortcutColor', e.target.value)}
            className="size-8 cursor-pointer rounded border-0 bg-transparent p-0"
          />
        </label>
      </Section>
      <Section title="Widgets" hint="How widget panels sit over your photo.">
        <Segmented<WidgetStyle>
          label="Widget style"
          value={widgetStyle}
          onChange={(v) => set('widgetStyle', v)}
          options={[
            { value: 'glass', label: 'Glass' },
            { value: 'clear', label: 'Clear' },
            { value: 'solid', label: 'Solid' },
            { value: 'tinted', label: 'Tinted' },
          ]}
        />
        {widgetStyle === 'glass' && glassEffects && (
          <Slider
            label="Glass opacity"
            min={0.3}
            max={1}
            step={0.02}
            value={glassOpacity}
            onChange={(v) => set('glassOpacity', v)}
            format={(v) => `${Math.round(v * 100)}%`}
          />
        )}
      </Section>
      <Section title="Panels" hint="How widgets and menus look over your photo.">
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Panel appearance">
          {(
            [
              { value: 'light', label: 'Light', Icon: Sun },
              { value: 'dark', label: 'Dark', Icon: Moon },
              { value: 'auto', label: 'System', Icon: Monitor },
            ] as const
          ).map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={appearance === value}
              aria-label={label}
              title={label}
              onClick={() => set('appearance', value)}
              className={cn(
                'grid justify-items-center gap-1.5 rounded-[14px] py-2.5 transition-colors',
                appearance === value ? 'bg-surface-hover text-fg' : 'text-fg-muted hover:bg-surface-sunken',
              )}
            >
              <Icon size={18} aria-hidden />
              <span className="text-xs">{label}</span>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Accent" hint="Tints the clock, buttons, highlights and your panels.">
        <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Accent colour">
          {ACCENTS.map((a) => (
            <button
              key={a.value}
              type="button"
              role="radio"
              aria-checked={accent === a.value}
              onClick={() => set('accent', a.value)}
              className={cn(
                'grid justify-items-center gap-2 rounded-[14px] py-3 transition-colors',
                accent === a.value ? 'bg-surface-hover' : 'hover:bg-surface-sunken',
              )}
            >
              <span
                className="grid size-8 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--st-line)]"
                style={{ background: resolved === 'dark' ? a.dark : a.light }}
              >
                {accent === a.value && <Check size={14} strokeWidth={3} className="text-accent-fg" />}
              </span>
              <span className={cn('text-xs', accent === a.value ? 'text-fg' : 'text-fg-muted')}>{a.label}</span>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Clock">
        <Segmented<ClockFace>
          label="Clock face"
          value={clockFace}
          onChange={(v) => set('clockFace', v)}
          options={[
            { value: 'digital', label: 'Digital' },
            { value: 'analog', label: 'Analog' },
          ]}
        />
        {clockFace === 'digital' ? (
          <>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Clock typeface">
              {CLOCK_FONTS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  role="radio"
                  aria-checked={clockFont === f.value}
                  onClick={() => set('clockFont', f.value)}
                  className={cn(
                    'grid justify-items-center gap-1 rounded-[14px] py-4 transition-[background-color,box-shadow]',
                    clockFont === f.value
                      ? 'bg-surface-hover shadow-[inset_0_0_0_1.5px_var(--st-accent)]'
                      : 'bg-surface-sunken hover:bg-surface-hover',
                  )}
                >
                  <span
                    className="text-[1.6rem] leading-none text-fg"
                    style={{
                      fontFamily: f.family,
                      fontVariationSettings: f.value === 'editorial' ? "'opsz' 11" : f.variation,
                      fontWeight: f.value === 'editorial' ? 600 : f.weight,
                      fontSize: f.value === 'editorial' ? '1.9rem' : undefined,
                      letterSpacing: '-0.03em',
                    }}
                  >
                    9:41
                  </span>
                  <span className="text-xs text-fg-muted">{f.label}</span>
                </button>
              ))}
            </div>
            {clockFace === 'digital' && <Switch label="12-hour clock" checked={hour12} onChange={(v) => set('hour12', v)} />}
          </>
        ) : (
          <>
            <Segmented<AnalogStyle>
              label="Dial"
              value={analogStyle}
              onChange={(v) => set('analogStyle', v)}
              options={[
                { value: 'minimal', label: 'Minimal' },
                { value: 'classic', label: 'Classic' },
                { value: 'roman', label: 'Roman' },
                { value: 'dots', label: 'Dots' },
              ]}
            />
            <Segmented<AnalogHands>
              label="Hands"
              value={analogHands}
              onChange={(v) => set('analogHands', v)}
              options={[
                { value: 'slim', label: 'Slim' },
                { value: 'bold', label: 'Bold' },
                { value: 'tapered', label: 'Tapered' },
              ]}
            />
            <Switch label="Seconds hand" checked={analogSeconds} onChange={(v) => set('analogSeconds', v)} />
            {analogSeconds && (
              <Switch
                label="Smooth sweep"
                description="Off ticks once a second."
                checked={analogSweep}
                onChange={(v) => set('analogSweep', v)}
              />
            )}
          </>
        )}
      </Section>
      <Section title="Quote" hint="How often the quote changes. Show or hide it per screen under Layout, On the page.">
        <Segmented<QuoteMode>
          label="Quote"
          value={quoteMode === 'off' ? 'daily' : quoteMode}
          onChange={(v) => set('quoteMode', v)}
          options={[
            { value: 'daily', label: 'Daily' },
            { value: 'every-tab', label: 'Every tab' },
          ]}
        />
      </Section>
    </>
  )
}
