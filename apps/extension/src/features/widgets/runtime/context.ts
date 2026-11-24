import type { widgetDefinition as wd, Workspace } from '@stilltab/core'

/**
 * Where a declared data field is stored: a legacy workspace key (first-party
 * widgets that predate the bucket, so saved data and backups keep their
 * shape) or the generic per-widget bucket (everything new).
 */
export type FieldLocation = { kind: 'workspace'; key: keyof Workspace } | { kind: 'bucket'; widget: string; name: string }

/** What a block may know about its widget: only its own declared fields and where they live. */
export type BlockContext = {
  field: (name: string) => wd.Field
  where: (name: string) => FieldLocation
}
