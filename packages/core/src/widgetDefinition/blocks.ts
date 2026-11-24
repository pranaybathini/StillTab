import { z } from 'zod'

/**
 * The block registry: block type -> its props schema.
 *
 * To add a block: add ONE entry here, then ONE renderer in the extension's
 * `widgets/runtime/blocks.tsx` (the renderer map is typed against this
 * registry, so a missing renderer is a compile error).
 *
 * Deliberately NOT blocks (v1): anything that runs logic, calls a URL, embeds
 * HTML/iframes/images, nests other blocks, or reads data outside the widget's
 * own declared fields. See PRD §11.4 and RESEARCH §3 item 7.
 */
const short = (max: number) => z.string().trim().min(1).max(max)

export const BLOCK_SCHEMAS = {
  /** Static copy. Plain text only; never interpreted as markup. */
  text: z.strictObject({
    type: z.literal('text'),
    variant: z.enum(['title', 'body', 'caption']).default('body'),
    value: short(280),
  }),

  /**
   * One line of text bound to a data field. Shows the prompt and an input until
   * a value exists, then collapses to the value (select to edit again).
   * Commits on Enter or blur.
   */
  lineInput: z.strictObject({
    type: z.literal('lineInput'),
    field: short(40),
    prompt: short(120),
    placeholder: z.string().max(120).default(''),
    /** Shown under the input while editing. */
    hint: z.string().max(160).default(''),
    /** Shown under the value while it is set. */
    setHint: z.string().max(160).default(''),
  }),

  /** A multi-line scratchpad bound to a data field; saves shortly after typing stops. */
  textArea: z.strictObject({
    type: z.literal('textArea'),
    field: short(40),
    label: short(60),
    placeholder: z.string().max(160).default(''),
    height: z.enum(['regular', 'tall']).default('regular'),
    savedLabel: z.string().max(60).default('Saved'),
    savingLabel: z.string().max(60).default('Saving…'),
  }),

  /**
   * A named date and the days left until it. `labelField` holds the name (text),
   * `dateField` the date (date). Counts down, shows "today", then days since.
   */
  countdown: z.strictObject({
    type: z.literal('countdown'),
    labelField: short(40),
    dateField: short(40),
    labelPrompt: short(60),
    labelPlaceholder: z.string().max(80).default(''),
  }),
} as const

export type BlockType = keyof typeof BLOCK_SCHEMAS
export type Block = z.infer<(typeof BLOCK_SCHEMAS)[BlockType]>
export type BlockOf<T extends BlockType> = z.infer<(typeof BLOCK_SCHEMAS)[T]>

export const BLOCK_TYPES = Object.keys(BLOCK_SCHEMAS) as BlockType[]

export const blockSchema = z.discriminatedUnion(
  'type',
  Object.values(BLOCK_SCHEMAS) as unknown as [(typeof BLOCK_SCHEMAS)[BlockType], ...(typeof BLOCK_SCHEMAS)[BlockType][]],
)

/** Blocks that read/write a data field, and which field kinds they accept. */
export const BLOCK_FIELD_KINDS: Partial<Record<BlockType, readonly string[]>> = {
  lineInput: ['text', 'dailyText'],
  textArea: ['text'],
}

/** Blocks that bind several fields: block prop -> accepted kinds. */
export const BLOCK_MULTI_FIELDS: Partial<Record<BlockType, Record<string, readonly string[]>>> = {
  countdown: { labelField: ['text'], dateField: ['date'] },
}
