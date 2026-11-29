import { asset } from '@/shared/platform/asset'
import { useMemo } from 'react'
import { DEFAULT_TAB_TITLE, TAB_EMOJI_PALETTE, TAB_GLYPHS, TAB_TILE_COLORS, type TabIcon } from '@stilltab/core'
import { Segmented, Switch, TextField } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { Block } from './Block'
import { GLYPH_ICONS, TILE_COLORS } from './tabGlyphs'
import { renderTabIcon } from './tabIcon'

const ICONS: { value: TabIcon; label: string }[] = [
  { value: 'default', label: 'Default' },
  { value: 'glyph', label: 'Icon' },
  { value: 'emoji', label: 'Emoji' },
  { value: 'letter', label: 'Letter' },
]

const pick = (on: boolean) =>
  `grid place-items-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
    on ? 'border-accent bg-accent/15 text-fg' : 'border-line text-fg-muted hover:bg-fg/5'
  }`

export function TabSection() {
  const title = useWorkspace((s) => s.tabTitle)
  const stored = useWorkspace((s) => s.tabIcon)
  // Clock was retired; anything saved with it shows as Default.
  const icon: TabIcon = stored === 'clock' ? 'default' : stored
  const emoji = useWorkspace((s) => s.tabEmoji)
  const glyph = useWorkspace((s) => s.tabGlyph)
  const tileColor = useWorkspace((s) => s.tabTileColor)
  const hour12 = useWorkspace((s) => s.hour12)
  const showsTimer = useWorkspace((s) => s.tabTitleShowsTimer)
  const set = useWorkspace((s) => s.set)

  const shownTitle = title.trim() || DEFAULT_TAB_TITLE
  const previewIcon = useMemo(
    () =>
      icon === 'default' ? undefined : renderTabIcon({ kind: icon, emoji, glyph, tileColor, title: shownTitle, now: new Date(), hour12 }),
    [icon, emoji, glyph, tileColor, shownTitle, hour12],
  )

  return (
    <Block
      title="Browser tab"
      hint="What appears in the browser's tab strip: a small icon and the title beside it. Drawn on this device; nothing is downloaded."
    >
      <div
        aria-label="Tab preview"
        className="flex h-9 w-56 max-w-full items-center gap-2 rounded-t-lg border border-b-0 border-line bg-fg/5 px-3 text-sm text-fg"
      >
        {previewIcon ? (
          <img src={previewIcon} alt="" width={16} height={16} className="size-4 shrink-0 rounded-[3px]" />
        ) : (
          <img src={asset('icon/32.png')} alt="" width={16} height={16} className="size-4 shrink-0 rounded-[3px]" />
        )}
        <span className="truncate">{shownTitle}</span>
      </div>
      <TextField
        label="Title"
        value={title}
        maxLength={60}
        placeholder={`${DEFAULT_TAB_TITLE} (used when left empty)`}
        onChange={(e) => set('tabTitle', e.target.value)}
        // An empty title would fall back to the default on the next load; do it now so what you see is what is saved.
        onBlur={(e) => !e.target.value.trim() && set('tabTitle', DEFAULT_TAB_TITLE)}
      />
      <Switch
        label="Show the timer in the title"
        description="While a focus session runs."
        checked={showsTimer}
        onChange={(v) => set('tabTitleShowsTimer', v)}
      />
      <Segmented<TabIcon> label="Tab icon" value={icon} onChange={(v) => set('tabIcon', v)} options={ICONS} />
      {icon === 'glyph' && (
        <>
          <div role="group" aria-label="Icon" className="grid grid-cols-8 gap-1.5">
            {TAB_GLYPHS.map((g) => {
              const Icon = GLYPH_ICONS[g]
              return (
                <button
                  key={g}
                  type="button"
                  aria-label={g.replace('-', ' ')}
                  aria-pressed={g === glyph}
                  onClick={() => set('tabGlyph', g)}
                  className={`${pick(g === glyph)} size-9`}
                >
                  <Icon size={18} />
                </button>
              )
            })}
          </div>
          <div role="group" aria-label="Tile colour" className="flex gap-2">
            {TAB_TILE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={TILE_COLORS[c].label}
                aria-pressed={c === tileColor}
                onClick={() => set('tabTileColor', c)}
                style={{ background: TILE_COLORS[c].bg }}
                className={`size-7 rounded-full border-2 ${c === tileColor ? 'border-fg' : 'border-line'} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
              />
            ))}
          </div>
        </>
      )}
      {icon === 'emoji' && (
        <>
          <div role="group" aria-label="Emoji" className="grid grid-cols-8 gap-1.5">
            {TAB_EMOJI_PALETTE.map((e) => (
              <button
                key={e}
                type="button"
                aria-label={`Use ${e}`}
                aria-pressed={e === emoji}
                onClick={() => set('tabEmoji', e)}
                className={`${pick(e === emoji)} size-9 text-lg`}
              >
                {e}
              </button>
            ))}
          </div>
          <TextField
            label="Or type your own emoji"
            placeholder="🙂"
            value={emoji}
            maxLength={8}
            onChange={(e) => set('tabEmoji', e.target.value)}
            className="w-24 text-center"
          />
        </>
      )}
      {icon === 'letter' && <p className="text-sm text-fg-subtle">Uses the first letter of the title.</p>}
    </Block>
  )
}
