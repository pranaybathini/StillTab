import { useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import {
  BLOCK_KINDS,
  CUSTOM_NAME_MAX,
  definitionToDraft,
  draftHasErrors,
  draftToDefinition,
  emptyDraft,
  MAX_CUSTOM_BLOCKS,
  newBlock,
  validateDraft,
  type BlockDraft,
  type BlockKind,
  type WidgetDraft,
} from '@stilltab/core'
import { Button, cn, IconButton, Segmented, TextField } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { bucketContext, DefinitionBlocks } from '@/features/widgets/runtime/defineFirstParty'
import { FieldSandboxContext } from '@/features/widgets/runtime/useField'
import { saveDraft } from './actions'
import { customIcon, CUSTOM_ICONS, ICON_CHOICES } from './icons'

const PREVIEW_ID = 'custom:preview0'

const KIND_LABEL: Record<BlockKind, string> = { text: 'Text', line: 'One line', area: 'Notes box', countdown: 'Countdown' }
const KIND_HELP: Record<BlockKind, string> = {
  text: 'Fixed words: a title, a sentence or a note to yourself.',
  line: 'A single line you type once and see at a glance.',
  area: 'A larger box for longer notes.',
  countdown: 'A name and a date, and the days left.',
}

type Props = {
  /** Id of the custom widget being edited; omitted to create a new one. */
  editId?: string
  onDone: () => void
}

/** Build or edit a widget: pick a name and icon, add blocks, watch it take shape, save. */
export function WidgetBuilder({ editId, onDone }: Props) {
  const [draft, setDraft] = useState<WidgetDraft>(() => {
    const def = editId ? useWorkspace.getState().customWidgets.find((d) => d.id === editId) : undefined
    return def ? definitionToDraft(def) : emptyDraft()
  })
  const [showErrors, setShowErrors] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [sandbox, setSandbox] = useState<Record<string, unknown>>({})

  const errors = useMemo(() => validateDraft(draft), [draft])
  const shown = showErrors ? errors : { block: [] as (string | undefined)[] }

  // The preview keeps showing the last valid version while a label is half typed.
  const lastGood = useRef<ReturnType<typeof draftToDefinition>>(null as never)
  const built = draftToDefinition(draft, PREVIEW_ID)
  if (built.ok || !lastGood.current) lastGood.current = built
  const preview = lastGood.current

  const patch = (p: Partial<WidgetDraft>) => setDraft((d) => ({ ...d, ...p }))
  const setBlock = (i: number, b: BlockDraft) => patch({ blocks: draft.blocks.map((x, j) => (j === i ? b : x)) })
  const move = (i: number, dir: -1 | 1) => {
    const blocks = [...draft.blocks]
    ;[blocks[i], blocks[i + dir]] = [blocks[i + dir], blocks[i]]
    patch({ blocks })
  }

  const save = () => {
    if (draftHasErrors(errors)) return setShowErrors(true)
    const r = saveDraft(draft, editId)
    if (r.ok) onDone()
    else setSaveError(r.errors.join(' '))
  }

  const Icon = customIcon(draft.icon)

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <h3 className="text-md font-semibold text-fg">{editId ? 'Edit widget' : 'New widget'}</h3>

      <section aria-label="Preview" className="grid gap-2">
        <p className="text-sm text-fg-muted">Preview. Try it out; nothing here is saved.</p>
        <div className="st-surface grid grid-cols-[minmax(0,1fr)] gap-4 p-5">
          <h4 className="flex items-center gap-2 truncate text-base font-semibold text-fg">
            <Icon size={16} strokeWidth={1.8} aria-hidden />
            {draft.name.trim() || 'Untitled widget'}
          </h4>
          {preview.ok ? (
            <FieldSandboxContext.Provider value={{ values: sandbox, write: (n, v) => setSandbox((s) => ({ ...s, [n]: v })) }}>
              <DefinitionBlocks def={preview.definition} ctx={bucketContext(preview.definition)} />
            </FieldSandboxContext.Provider>
          ) : (
            <p className="rounded-[11px] border border-dashed border-line-strong px-3 py-4 text-center text-sm text-fg-subtle">
              {draft.blocks.length > 0 ? 'Empty block. Fill it in to see it here.' : 'Add a block to see it here.'}
            </p>
          )}
        </div>
      </section>

      <TextField
        label="Name"
        value={draft.name}
        onChange={(e) => patch({ name: e.target.value })}
        placeholder="Reading list"
        hint={`${draft.name.trim().length}/${CUSTOM_NAME_MAX}`}
        error={shown.name}
        autoFocus={!editId}
      />

      <div className="grid gap-1.5">
        <span id="icon-label" className="text-sm text-fg-muted">
          Icon
        </span>
        <div role="radiogroup" aria-labelledby="icon-label" className="grid grid-cols-8 gap-1">
          {ICON_CHOICES.map((key) => {
            const Choice = CUSTOM_ICONS[key]
            const on = draft.icon === key
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={key}
                title={key}
                onClick={() => patch({ icon: key })}
                className={cn(
                  'grid aspect-square place-items-center rounded-[11px] transition-colors',
                  on ? 'bg-accent text-accent-fg' : 'bg-surface-sunken text-fg-muted hover:bg-surface-hover hover:text-fg',
                )}
              >
                <Choice size={16} strokeWidth={1.7} />
              </button>
            )
          })}
        </div>
      </div>

      <section aria-label="Blocks" className="grid gap-3">
        <div>
          <h4 className="text-base font-semibold text-fg">Blocks</h4>
          <p className="text-sm text-fg-subtle">Shown top to bottom. Up to {MAX_CUSTOM_BLOCKS}.</p>
        </div>
        {draft.blocks.map((b, i) => (
          <BlockEditor
            key={i}
            block={b}
            error={shown.block[i]}
            onChange={(nb) => setBlock(i, nb)}
            onUp={i > 0 ? () => move(i, -1) : undefined}
            onDown={i < draft.blocks.length - 1 ? () => move(i, 1) : undefined}
            onRemove={() => patch({ blocks: draft.blocks.filter((_, j) => j !== i) })}
          />
        ))}
        {shown.blocks && <p className="text-xs text-danger">{shown.blocks}</p>}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Add a block">
          {BLOCK_KINDS.map((k) => (
            <Button
              key={k}
              size="sm"
              icon={<Plus size={14} />}
              title={KIND_HELP[k]}
              disabled={draft.blocks.length >= MAX_CUSTOM_BLOCKS}
              onClick={() => patch({ blocks: [...draft.blocks, newBlock(k)] })}
            >
              {KIND_LABEL[k]}
            </Button>
          ))}
        </div>
      </section>

      {saveError && (
        <p role="alert" className="text-sm text-danger">
          {saveError}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button variant="primary" onClick={save}>
          {editId ? 'Save changes' : 'Create widget'}
        </Button>
      </div>
    </div>
  )
}

function BlockEditor({
  block,
  error,
  onChange,
  onUp,
  onDown,
  onRemove,
}: {
  block: BlockDraft
  error?: string
  onChange: (b: BlockDraft) => void
  onUp?: () => void
  onDown?: () => void
  onRemove: () => void
}) {
  const kind: BlockKind = block.kind
  return (
    <div className="grid gap-3 rounded-[14px] bg-surface-sunken/60 p-3 ring-1 ring-line">
      <div className="flex items-center justify-between gap-1">
        <span className="text-sm font-medium text-fg">{KIND_LABEL[kind]}</span>
        <div className="flex">
          <IconButton size="sm" label="Move block up" disabled={!onUp} onClick={onUp}>
            <ArrowUp size={14} />
          </IconButton>
          <IconButton size="sm" label="Move block down" disabled={!onDown} onClick={onDown}>
            <ArrowDown size={14} />
          </IconButton>
          <IconButton size="sm" label="Remove block" onClick={onRemove}>
            <Trash2 size={14} />
          </IconButton>
        </div>
      </div>
      {block.kind === 'text' ? (
        <>
          <Segmented
            label="Text style"
            size="sm"
            value={block.variant}
            onChange={(variant) => onChange({ ...block, variant })}
            options={[
              { value: 'title', label: 'Title' },
              { value: 'body', label: 'Text' },
              { value: 'caption', label: 'Small' },
            ]}
          />
          <TextField label="Text" value={block.value} onChange={(e) => onChange({ ...block, value: e.target.value })} error={error} />
        </>
      ) : (
        <>
          <TextField
            label={block.kind === 'countdown' ? 'Question' : 'Label'}
            value={block.label}
            onChange={(e) => onChange({ ...block, label: e.target.value })}
            placeholder={block.kind === 'countdown' ? 'What are you counting down to?' : block.kind === 'area' ? 'Notes' : 'Current book'}
            error={error}
          />
          <TextField
            label="Placeholder (optional)"
            value={block.placeholder}
            onChange={(e) => onChange({ ...block, placeholder: e.target.value })}
          />
          {block.kind === 'area' && (
            <Segmented
              label="Box height"
              size="sm"
              value={block.tall ? 'tall' : 'regular'}
              onChange={(v) => onChange({ ...block, tall: v === 'tall' })}
              options={[
                { value: 'regular', label: 'Regular' },
                { value: 'tall', label: 'Tall' },
              ]}
            />
          )}
        </>
      )}
    </div>
  )
}
