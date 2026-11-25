import { parseWidgetDefinition, type WidgetDefinition } from './widgetDefinition'
import { clearWidgetData } from './widgetData'
import { isCustomWidgetId, isFirstPartyId, isInstanceId } from './widgets'
import type { WidgetId, Workspace } from './types'

/**
 * Widgets the user builds without code. A custom widget is plain data: a
 * `WidgetDefinition` (the same strict, data-only schema first-party widgets
 * use) kept in `workspace.customWidgets`. The builder edits a friendlier
 * "draft"; this file turns drafts into definitions and keeps the workspace
 * consistent when a widget is saved or deleted. Pure: no browser imports.
 */

export const MAX_CUSTOM_WIDGETS = 8
export const MAX_CUSTOM_BLOCKS = 6
export const CUSTOM_NAME_MAX = 24
const LABEL_MAX = 60
const PLACEHOLDER_MAX = 80
const TEXT_MAX = 280

/** Icon keys a custom widget may use. The extension maps each to a drawing; the list is the allowlist. */
export const CUSTOM_ICON_KEYS = [
  'sparkles',
  'star',
  'heart',
  'book',
  'coffee',
  'dumbbell',
  'leaf',
  'music',
  'lightbulb',
  'target',
  'pencil',
  'smile',
  'moon',
  'sun',
  'flag',
  'compass',
] as const
export type CustomIconKey = (typeof CUSTOM_ICON_KEYS)[number]
export const DEFAULT_CUSTOM_ICON: CustomIconKey = 'sparkles'

// ---------------------------------------------------------------- drafts

export type TextVariant = 'title' | 'body' | 'caption'

/** What one block looks like in the builder. `key` is the stored data field once it exists; never changes on rename. */
export type BlockDraft =
  | { kind: 'text'; variant: TextVariant; value: string }
  | { kind: 'line'; label: string; placeholder: string; key?: string }
  | { kind: 'area'; label: string; placeholder: string; tall: boolean; key?: string }
  | { kind: 'countdown'; label: string; placeholder: string; key?: string }

export type WidgetDraft = { name: string; icon: string; description: string; blocks: BlockDraft[] }

export const BLOCK_KINDS = ['text', 'line', 'area', 'countdown'] as const
export type BlockKind = (typeof BLOCK_KINDS)[number]

export const emptyDraft = (): WidgetDraft => ({
  name: '',
  icon: DEFAULT_CUSTOM_ICON,
  description: '',
  blocks: [{ kind: 'line', label: '', placeholder: '' }],
})

export const newBlock = (kind: BlockKind): BlockDraft =>
  kind === 'text'
    ? { kind, variant: 'body', value: '' }
    : kind === 'area'
      ? { kind, label: '', placeholder: '', tall: false }
      : { kind, label: '', placeholder: '' }

/** A data-field key from a label: lowercase letters, digits and dashes, starting with a letter. */
export const slugKey = (label: string): string => {
  const base = label
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24)
    .replace(/-+$/, '')
  if (!base) return 'field'
  return /^[a-z]/.test(base) ? (base.length < 2 ? `${base}-1` : base) : `f-${base}`
}

const keyed = (b: BlockDraft): b is Exclude<BlockDraft, { kind: 'text' }> => b.kind !== 'text'
const dateKey = (key: string) => `${key}-date`

/** Gives every data block a unique key. Existing keys are kept so stored data survives a rename. */
export const assignKeys = (blocks: BlockDraft[]): BlockDraft[] => {
  const used = new Set<string>()
  for (const b of blocks) if (keyed(b) && b.key) used.add(b.key).add(dateKey(b.key))
  return blocks.map((b) => {
    if (!keyed(b) || b.key) return b
    const base = slugKey(b.label)
    let key = base
    for (let n = 2; used.has(key) || used.has(dateKey(key)); n++) key = `${base}-${n}`
    used.add(key).add(dateKey(key))
    return { ...b, key }
  })
}

export type DraftErrors = { name?: string; blocks?: string; block: (string | undefined)[] }

export const validateDraft = (d: WidgetDraft): DraftErrors => {
  const errors: DraftErrors = { block: d.blocks.map(() => undefined) }
  const name = d.name.trim()
  if (!name) errors.name = 'Give the widget a name.'
  else if (name.length > CUSTOM_NAME_MAX) errors.name = `Keep the name to ${CUSTOM_NAME_MAX} characters.`
  if (d.blocks.length < 1) errors.blocks = 'Add at least one block.'
  else if (d.blocks.length > MAX_CUSTOM_BLOCKS) errors.blocks = `A widget can have up to ${MAX_CUSTOM_BLOCKS} blocks.`
  d.blocks.forEach((b, i) => {
    if (b.kind === 'text') {
      const v = b.value.trim()
      if (!v) errors.block[i] = 'Write some text.'
      else if (v.length > TEXT_MAX) errors.block[i] = `Keep text to ${TEXT_MAX} characters.`
      return
    }
    const label = b.label.trim()
    if (!label) errors.block[i] = 'Give it a label.'
    else if (label.length > LABEL_MAX) errors.block[i] = `Keep the label to ${LABEL_MAX} characters.`
    else if (b.placeholder.length > PLACEHOLDER_MAX) errors.block[i] = `Keep the placeholder to ${PLACEHOLDER_MAX} characters.`
  })
  return errors
}

export const draftHasErrors = (e: DraftErrors): boolean => !!e.name || !!e.blocks || e.block.some(Boolean)

export type DraftResult = { ok: true; definition: WidgetDefinition } | { ok: false; errors: string[] }

/** Build the stored definition. `version` is the definition's revision (previous + 1 when editing). */
export const draftToDefinition = (draft: WidgetDraft, id: string, version = 1): DraftResult => {
  const errors = validateDraft(draft)
  if (draftHasErrors(errors)) return { ok: false, errors: [errors.name, errors.blocks, ...errors.block].filter((e): e is string => !!e) }
  const data: Record<string, unknown> = {}
  const blocks = assignKeys(draft.blocks).map((b) => {
    if (b.kind === 'text') return { type: 'text', variant: b.variant, value: b.value.trim() }
    const key = b.key as string
    const label = b.label.trim()
    if (b.kind === 'line') {
      data[key] = { kind: 'text', maxLength: 500 }
      return { type: 'lineInput', field: key, prompt: label, placeholder: b.placeholder.trim() }
    }
    if (b.kind === 'area') {
      data[key] = { kind: 'text', maxLength: 20_000 }
      return { type: 'textArea', field: key, label, placeholder: b.placeholder.trim(), height: b.tall ? 'tall' : 'regular' }
    }
    data[key] = { kind: 'text', maxLength: 60 }
    data[dateKey(key)] = { kind: 'date' }
    return { type: 'countdown', labelField: key, dateField: dateKey(key), labelPrompt: label, labelPlaceholder: b.placeholder.trim() }
  })
  const parsed = parseWidgetDefinition({
    schemaVersion: 1,
    id,
    version,
    name: draft.name.trim(),
    icon: draft.icon,
    description: draft.description.trim(),
    data,
    blocks,
  })
  if (!parsed.ok) return parsed
  return isValidCustomWidget(parsed.definition) ? parsed : { ok: false, errors: ['This widget is not allowed as a custom widget.'] }
}

/** The editable form of a stored definition (keys kept, so edits do not orphan data). */
export const definitionToDraft = (def: WidgetDefinition): WidgetDraft => ({
  name: def.name,
  icon: def.icon ?? DEFAULT_CUSTOM_ICON,
  description: def.description,
  blocks: def.blocks.map((b): BlockDraft => {
    if (b.type === 'text') return { kind: 'text', variant: b.variant, value: b.value }
    if (b.type === 'lineInput') return { kind: 'line', label: b.prompt, placeholder: b.placeholder, key: b.field }
    if (b.type === 'textArea') return { kind: 'area', label: b.label, placeholder: b.placeholder, tall: b.height === 'tall', key: b.field }
    return { kind: 'countdown', label: b.labelPrompt, placeholder: b.labelPlaceholder, key: b.labelField }
  }),
})

// ------------------------------------------------------------------- ids

/** `custom:` + a short lowercase alphanumeric uid, never one already taken. `random` is injectable for tests. */
export const newCustomId = (taken: readonly string[], random: () => string): string => {
  for (let i = 0; i < 20; i++) {
    const short = random()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 8)
    const id = `custom:${short.padEnd(4, '0')}`
    if (!taken.includes(id)) return id
  }
  throw new Error('Could not make a unique widget id')
}

// ------------------------------------------------------------ validation

/** A stored custom widget: a valid definition with a custom id, and no powers beyond data blocks. */
export const isValidCustomWidget = (def: WidgetDefinition): boolean =>
  isCustomWidgetId(def.id) && def.capabilities.length === 0 && Object.keys(def.cache).length === 0

/**
 * Every load and import goes through here: each entry is re-validated with the
 * widget definition schema, bad or duplicate ones are dropped, the list is capped.
 */
export const sanitizeCustomWidgets = (raw: unknown): { widgets: WidgetDefinition[]; dropped: number } => {
  if (!Array.isArray(raw)) return { widgets: [], dropped: 0 }
  const widgets: WidgetDefinition[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    const r = parseWidgetDefinition(item)
    if (!r.ok || !isValidCustomWidget(r.definition) || seen.has(r.definition.id) || widgets.length >= MAX_CUSTOM_WIDGETS) continue
    seen.add(r.definition.id)
    widgets.push(r.definition)
  }
  return { widgets, dropped: raw.length - widgets.length }
}

// ------------------------------------------------------- workspace edits

export type CustomSlice = Pick<Workspace, 'customWidgets' | 'enabled' | 'pinned' | 'placements' | 'widgetData' | 'screens'>

/** Removes ids that no longer exist (deleted custom widgets) from every list that names a widget. */
export const pruneToCatalogue = <T extends CustomSlice>(w: T): T => {
  const alive = new Set(w.customWidgets.map((d) => d.id))
  const known = (id: string) => isFirstPartyId(id) || isInstanceId(id) || alive.has(id)
  const keep = (ids: WidgetId[]) => ids.filter(known)
  let widgetData = w.widgetData
  for (const id of Object.keys(widgetData)) if (isCustomWidgetId(id) && !alive.has(id)) widgetData = clearWidgetData(widgetData, id)
  return {
    ...w,
    enabled: keep(w.enabled),
    pinned: { ...w.pinned, left: keep(w.pinned.left), right: keep(w.pinned.right) },
    placements: Object.fromEntries(Object.entries(w.placements).filter(([id]) => known(id))),
    // Screens parked in the background hold their own pins and positions.
    screens: w.screens.map((sc) => ({
      ...sc,
      pinned: { ...sc.pinned, left: keep(sc.pinned.left), right: keep(sc.pinned.right) },
      placements: Object.fromEntries(Object.entries(sc.placements).filter(([id]) => known(id))),
    })),
    widgetData,
  }
}

/** Add a new custom widget (and turn it on) or replace an edited one. Null when the limit is reached. */
export const saveCustomWidget = (s: CustomSlice, def: WidgetDefinition): CustomSlice | null => {
  const id = def.id
  if (!isCustomWidgetId(id)) return null
  const at = s.customWidgets.findIndex((d) => d.id === id)
  if (at < 0 && s.customWidgets.length >= MAX_CUSTOM_WIDGETS) return null
  if (at < 0) return { ...s, customWidgets: [...s.customWidgets, def], enabled: s.enabled.includes(id) ? s.enabled : [...s.enabled, id] }
  // Keep only the stored values whose field still exists; the rest would be invisible and exported.
  const bucket = s.widgetData[id]
  const kept = bucket ? Object.fromEntries(Object.entries(bucket).filter(([k]) => k in def.data)) : undefined
  return {
    ...s,
    customWidgets: s.customWidgets.map((d, i) => (i === at ? def : d)),
    widgetData: kept ? { ...s.widgetData, [id]: kept } : s.widgetData,
  }
}

/** Delete a custom widget with its stored data, its pin and its canvas position. */
export const removeCustomWidget = (s: CustomSlice, id: string): CustomSlice =>
  pruneToCatalogue({ ...s, customWidgets: s.customWidgets.filter((d) => d.id !== id) })
