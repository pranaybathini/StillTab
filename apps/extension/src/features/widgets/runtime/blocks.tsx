import { useEffect, useId, useState, type ReactElement } from 'react'
import { dayKey, daysUntil, type widgetDefinition as wd } from '@stilltab/core'
import { useField } from './useField'
import type { BlockContext } from './context'

const DISPLAY = { fontVariationSettings: "'opsz' 36, 'SOFT' 100" }

/** Static copy. */
function TextBlock({ block }: { block: wd.BlockOf<'text'> }) {
  const cls = { title: 'font-display text-lg text-fg', body: 'text-base text-fg', caption: 'text-sm text-fg-subtle' }[block.variant]
  return (
    <p className={cls} style={block.variant === 'title' ? DISPLAY : undefined}>
      {block.value}
    </p>
  )
}

/** One line that collapses to its value once set. Commits on Enter or blur. */
function LineInputBlock({ block, ctx }: { block: wd.BlockOf<'lineInput'>; ctx: BlockContext }) {
  const [current, write] = useField(ctx.field(block.field), ctx.where(block.field))
  const id = useId()
  const [draft, setDraft] = useState(current)
  const [editing, setEditing] = useState(!current)

  const commit = () => {
    write(draft.trim())
    setEditing(!draft.trim())
  }

  if (!editing && current) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="grid w-full gap-2 rounded-field p-1 text-left hover:bg-surface-sunken"
      >
        <p className="font-display text-lg leading-snug text-fg" style={DISPLAY}>
          {current}
        </p>
        {block.setHint && <span className="text-sm text-fg-subtle">{block.setHint}</span>}
      </button>
    )
  }

  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        commit()
      }}
    >
      <label htmlFor={id} className="font-display text-lg text-fg" style={DISPLAY}>
        {block.prompt}
      </label>
      <input
        id={id}
        value={draft}
        autoFocus={!!current}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => draft.trim() && commit()}
        placeholder={block.placeholder}
        className="h-10 rounded-field bg-surface-sunken px-3 text-base text-fg placeholder:text-fg-subtle outline-none focus:bg-surface-hover"
      />
      {block.hint && <p className="text-sm text-fg-subtle">{block.hint}</p>}
    </form>
  )
}

/** Multi-line scratchpad. Typing never waits on storage: saves 400 ms after the last keystroke. */
function TextAreaBlock({ block, ctx }: { block: wd.BlockOf<'textArea'>; ctx: BlockContext }) {
  const [stored, write] = useField(ctx.field(block.field), ctx.where(block.field))
  const [value, setValue] = useState(stored)
  const [saved, setSaved] = useState(true)

  useEffect(() => setValue(stored), [stored])

  useEffect(() => {
    if (value === stored) return
    setSaved(false)
    const t = window.setTimeout(() => {
      write(value)
      setSaved(true)
    }, 400)
    return () => window.clearTimeout(t)
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={block.placeholder}
        aria-label={block.label}
        className={`st-scroll w-full resize-none rounded-field bg-surface-sunken p-3 text-base leading-relaxed text-fg placeholder:text-fg-subtle outline-none focus:bg-surface-hover ${block.height === 'tall' ? 'h-64' : 'h-44'}`}
      />
      <p className="text-right text-xs text-fg-subtle" aria-live="polite">
        {saved ? block.savedLabel : block.savingLabel}
      </p>
    </div>
  )
}

/** A named date and the days left until it. Both parts save as they change. */
function CountdownBlock({ block, ctx }: { block: wd.BlockOf<'countdown'>; ctx: BlockContext }) {
  const [label, writeLabel] = useField(ctx.field(block.labelField), ctx.where(block.labelField))
  const [date, writeDate] = useField(ctx.field(block.dateField), ctx.where(block.dateField))
  const id = useId()
  const days = date ? daysUntil(date, dayKey()) : undefined
  const headline = days === undefined ? '' : days === 0 ? 'Today' : days > 0 ? String(days) : String(-days)
  const caption =
    days === undefined ? '' : days === 0 ? '' : days > 0 ? (days === 1 ? 'day to go' : 'days to go') : days === -1 ? 'day ago' : 'days ago'

  return (
    <div className="grid gap-3">
      {days !== undefined && (
        <div aria-live="polite" className="grid justify-items-center gap-0.5 py-2 text-center">
          <p className="font-display text-[2.75rem] leading-none text-fg tabular-nums" style={DISPLAY}>
            {headline}
          </p>
          {caption && <p className="text-sm text-fg-muted">{caption}</p>}
          {label && <p className="mt-1 max-w-full truncate text-base text-fg">{label}</p>}
        </div>
      )}
      <div className="grid gap-2">
        <label htmlFor={`${id}-label`} className="text-sm text-fg-muted">
          {block.labelPrompt}
        </label>
        <input
          id={`${id}-label`}
          value={label}
          onChange={(e) => writeLabel(e.target.value)}
          placeholder={block.labelPlaceholder}
          className="h-10 rounded-field bg-surface-sunken px-3 text-base text-fg placeholder:text-fg-subtle outline-none focus:bg-surface-hover"
        />
        <input
          type="date"
          aria-label="Date"
          value={date}
          onChange={(e) => writeDate(e.target.value)}
          className="h-10 rounded-field bg-surface-sunken px-3 text-base text-fg outline-none focus:bg-surface-hover [color-scheme:inherit]"
        />
      </div>
    </div>
  )
}

/**
 * One renderer per block type. Typed against the core registry, so adding a
 * block there without a renderer here fails to compile.
 */
type Renderers = { [T in wd.BlockType]: (p: { block: wd.BlockOf<T>; ctx: BlockContext }) => ReactElement }

export const BLOCK_RENDERERS: Renderers = {
  text: ({ block }) => <TextBlock block={block} />,
  lineInput: LineInputBlock,
  textArea: TextAreaBlock,
  countdown: CountdownBlock,
}
