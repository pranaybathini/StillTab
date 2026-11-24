import { z } from 'zod'
import { isDayKey } from '../time'

/**
 * Persisted widget state ("data") is small and exported with backups.
 * Each field has a kind; the kind decides how the raw stored value is shaped.
 *
 *  - text:       stored as a plain string.
 *  - dailyText:  stored as { day, text }; reads as '' once the day has passed.
 *  - date:       stored as a YYYY-MM-DD string; anything else reads as ''.
 */
export const FIELD_SCHEMAS = {
  text: z.strictObject({ kind: z.literal('text'), maxLength: z.number().int().min(1).max(1_000_000).default(10_000) }),
  dailyText: z.strictObject({ kind: z.literal('dailyText'), maxLength: z.number().int().min(1).max(2_000).default(280) }),
  date: z.strictObject({ kind: z.literal('date') }),
} as const

export type FieldKind = keyof typeof FIELD_SCHEMAS
export type Field = z.infer<(typeof FIELD_SCHEMAS)[FieldKind]>

export const fieldSchema = z.discriminatedUnion(
  'kind',
  Object.values(FIELD_SCHEMAS) as unknown as [(typeof FIELD_SCHEMAS)[FieldKind], ...(typeof FIELD_SCHEMAS)[FieldKind][]],
)

/** Raw stored shape for each kind. */
export type RawDaily = { day: string; text: string }

/** Raw stored value -> text the UI shows. Tolerant: bad shapes read as ''. */
export function readField(kind: FieldKind, raw: unknown, today: string): string {
  if (kind === 'text') return typeof raw === 'string' ? raw : ''
  if (kind === 'date') return isDayKey(raw) ? raw : ''
  const r = raw as Partial<RawDaily> | null | undefined
  return r && r.day === today && typeof r.text === 'string' ? r.text : ''
}

/** Text from the UI -> raw stored value. Truncates to the field's limit. */
export function writeField(field: Field, text: string, today: string): string | RawDaily {
  if (field.kind === 'date') return isDayKey(text) ? text : ''
  const t = text.slice(0, field.maxLength)
  return field.kind === 'text' ? t : { day: today, text: t }
}
