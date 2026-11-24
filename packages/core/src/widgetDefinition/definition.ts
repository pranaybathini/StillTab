import { z } from 'zod'
import { blockSchema, BLOCK_FIELD_KINDS, BLOCK_MULTI_FIELDS } from './blocks'
import { fieldSchema } from './fields'

/** Current version of this contract's JSON shape. Bump only with a reader for the old one. */
export const WIDGET_SCHEMA_VERSION = 1

/**
 * Capabilities are first-party powers a definition may ask for, each reviewed
 * and bundled into the extension. None are needed by v1 widgets; the list is
 * the allowlist, so an unknown name is rejected.
 */
export const CAPABILITIES = ['notifications'] as const
export type Capability = (typeof CAPABILITIES)[number]

const slug = z.string().regex(/^[a-z][a-z0-9-]{1,39}$/, 'lowercase letters, digits and dashes, 2-40 chars')
const name = z.string().trim().min(1).max(40)
/** A user-made widget's id: `custom:` plus a short lowercase alphanumeric uid. Kept apart from `slug` so first-party ids never collide with it. */
export const CUSTOM_ID_PATTERN = /^custom:[a-z0-9]{4,24}$/

/**
 * A widget definition is DATA ONLY. Every object is strict, so `script`, `html`,
 * `url`, expressions, or any key not named here is rejected, not ignored.
 */
export const widgetDefinitionSchema = z
  .strictObject({
    schemaVersion: z.literal(WIDGET_SCHEMA_VERSION),
    id: z.union([slug, z.string().regex(CUSTOM_ID_PATTERN, 'custom:<4-24 lowercase letters or digits>')]),
    /** The definition's own revision (immutable once published). */
    version: z.number().int().min(1),
    name,
    /** Key into the host's icon set (never a URL). Unknown keys fall back to a default icon. */
    icon: slug.optional(),
    description: z.string().trim().max(140).default(''),
    capabilities: z.array(z.enum(CAPABILITIES)).max(CAPABILITIES.length).default([]),
    /** Small persisted state. Exported in backups. */
    data: z.record(slug, fieldSchema).default({}),
    /**
     * Large or regenerable state (fetched content, forecasts). Local only: never
     * exported, may be evicted, and has a hard size budget. Declared here so the
     * host can budget and clear it; no v1 widget uses it.
     */
    cache: z
      .record(
        slug,
        z.strictObject({
          maxBytes: z.number().int().min(1).max(1_000_000),
          ttlSeconds: z
            .number()
            .int()
            .min(1)
            .max(30 * 86_400),
        }),
      )
      .default({}),
    /** Flat list, rendered top to bottom. No nesting in v1. */
    blocks: z.array(blockSchema).min(1).max(12),
  })
  .superRefine((def, ctx) => {
    def.blocks.forEach((b, i) => {
      for (const [prop, kinds] of Object.entries(BLOCK_MULTI_FIELDS[b.type] ?? {})) {
        const name = (b as unknown as Record<string, string>)[prop]
        const f = def.data[name]
        if (!f) ctx.addIssue({ code: 'custom', path: ['blocks', i, prop], message: `unknown data field "${name}"` })
        else if (!kinds.includes(f.kind))
          ctx.addIssue({ code: 'custom', path: ['blocks', i, prop], message: `${b.type} ${prop} cannot be a ${f.kind} field` })
      }
      const accepted = BLOCK_FIELD_KINDS[b.type]
      if (!accepted) return
      const field = (b as { field: string }).field
      const f = def.data[field]
      if (!f) ctx.addIssue({ code: 'custom', path: ['blocks', i, 'field'], message: `unknown data field "${field}"` })
      else if (!accepted.includes(f.kind))
        ctx.addIssue({ code: 'custom', path: ['blocks', i, 'field'], message: `${b.type} cannot bind a ${f.kind} field` })
    })
    for (const k of Object.keys(def.data))
      if (k in def.cache) ctx.addIssue({ code: 'custom', path: ['cache', k], message: `"${k}" is both data and cache` })
  })

export type WidgetDefinition = z.infer<typeof widgetDefinitionSchema>
export type WidgetDefinitionInput = z.input<typeof widgetDefinitionSchema>

export type DefinitionResult = { ok: true; definition: WidgetDefinition } | { ok: false; errors: string[] }

/** Validate untrusted JSON (a future import, catalogue install, or a first-party file). */
export function parseWidgetDefinition(input: unknown): DefinitionResult {
  const r = widgetDefinitionSchema.safeParse(input)
  return r.success
    ? { ok: true, definition: r.data }
    : { ok: false, errors: r.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`) }
}

/** Typed authoring helper for first-party definitions: throws at module load if invalid. */
export function defineWidget(input: WidgetDefinitionInput): WidgetDefinition {
  const r = parseWidgetDefinition(input)
  if (!r.ok) throw new Error(`Invalid widget definition "${(input as { id?: string }).id}": ${r.errors.join('; ')}`)
  return r.definition
}
