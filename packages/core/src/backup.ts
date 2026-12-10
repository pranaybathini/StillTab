import { sanitizeWorkspace } from './schema'
import { EXPORT_FORMAT, migrate, WORKSPACE_VERSION } from './workspace'
import { sanitiseArcade } from './arcade/progress'
import type { ArcadeState } from './arcade/types'
import { sanitiseStash, type StashState } from './stash'
import type { Workspace } from './types'

/**
 * Importing a backup file (PRD 6.10). Unlike the lenient path used for stored
 * data, an import is untrusted input the user is about to replace their
 * workspace with: it is size-limited, format- and version-checked, and returns
 * a preview (what it contains, what could not be read) before anything changes.
 */

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024

export type BackupErrorCode = 'too-large' | 'not-json' | 'not-a-backup' | 'newer-version' | 'invalid-version' | 'no-data'

export type BackupError = { code: BackupErrorCode; message: string }

/**
 * What the preview shows. To make a new feature appear in import previews,
 * add one entry here: nothing else in the import path needs to change.
 */
export const BACKUP_SECTIONS: { label: string; count: (w: Workspace) => number; raw?: string; unique?: boolean; one?: string }[] = [
  { label: 'Tasks', count: (w) => w.tasks.length, raw: 'tasks', one: 'task' },
  { label: 'Shortcuts', count: (w) => w.shortcuts.length, raw: 'shortcuts', one: 'shortcut' },
  { label: 'Widgets enabled', count: (w) => w.enabled.length, raw: 'enabled', unique: true, one: 'widget enabled' },
  { label: 'Screens', count: (w) => w.screens.length + 1 },
  { label: 'Custom widgets', count: (w) => w.customWidgets.length, raw: 'customWidgets', one: 'custom widget' },
  { label: 'Notes characters', count: (w) => w.note.length },
]

export type BackupPreview = {
  exportedAt?: string
  /** Version the file was written with (before upgrading). */
  fromVersion: number
  sections: { label: string; incoming: number; current: number }[]
  /** Things in the file that could not be read and were left out. */
  warnings: string[]
}

/** `stash` is present only when the file carries one; an absent stash means "leave the current stashes alone". */
export type BackupResult =
  { ok: true; workspace: Workspace; stash?: StashState; arcade?: ArcadeState; preview: BackupPreview } | { ok: false; error: BackupError }

const fail = (code: BackupErrorCode, message: string): BackupResult => ({ ok: false, error: { code, message } })
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export const parseBackup = (text: string, current: Workspace): BackupResult => {
  // UTF-8 length is at most 3x the char count, so only measure bytes when it could matter.
  const bytes = text.length * 3 <= MAX_BACKUP_BYTES ? text.length : new TextEncoder().encode(text).length
  if (bytes > MAX_BACKUP_BYTES) return fail('too-large', 'This file is too large to be a Stilltab backup.')

  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return fail('not-json', 'This file is not valid JSON.')
  }

  if (!isObject(json) || json.format !== EXPORT_FORMAT) return fail('not-a-backup', 'This is not a Stilltab backup file.')

  const version = json.schemaVersion
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return fail('invalid-version', 'This backup has no valid version number.')
  }
  if (version > WORKSPACE_VERSION) {
    return fail('newer-version', 'This backup was made by a newer version of Stilltab. Update the extension, then try again.')
  }
  if (!isObject(json.data)) return fail('no-data', 'This backup contains no workspace data.')

  const upgraded = migrate(json.data, version)
  const workspace = sanitizeWorkspace(upgraded, current)
  // Unknown fields pass through by design, but storage-namespace keys must never ride along.
  for (const key of Object.keys(workspace)) {
    if (key.startsWith('stilltab:secret:') || key.startsWith('stilltab:cache:')) delete (workspace as Record<string, unknown>)[key]
  }

  const warnings: string[] = []
  for (const s of BACKUP_SECTIONS) {
    const rawList = s.raw ? upgraded[s.raw] : undefined
    if (Array.isArray(rawList)) {
      // Lists that are de-duplicated on load (widget ids) must not report the tidying as a loss.
      const total = s.unique ? new Set(rawList).size : rawList.length
      const dropped = total - s.count(workspace)
      if (dropped > 0) {
        const noun = dropped === 1 && s.one ? s.one : s.label.toLowerCase()
        warnings.push(`${dropped} ${noun} could not be read and ${dropped === 1 ? 'was' : 'were'} skipped.`)
      }
    }
  }

  let stash: StashState | undefined
  if ('stash' in json) {
    stash = sanitiseStash(json.stash)
    const incoming = isObject(json.stash) && Array.isArray(json.stash.sessions) ? json.stash.sessions.length : 0
    if (incoming > stash.sessions.length)
      warnings.push(`${incoming - stash.sessions.length} stashed sessions could not be read and were skipped.`)
  }

  // Game progress rides along the same way: a backup without it leaves what is on this device alone.
  let arcade: ArcadeState | undefined
  if ('arcade' in json) {
    if (isObject(json.arcade) && typeof json.arcade.version === 'number' && json.arcade.version > 1) {
      warnings.push('Game progress in this file was made by a newer version of Stilltab and was left out.')
    } else {
      arcade = sanitiseArcade(json.arcade)
    }
  }

  return {
    ok: true,
    workspace,
    ...(stash ? { stash } : {}),
    ...(arcade ? { arcade } : {}),
    preview: {
      exportedAt: typeof json.exportedAt === 'string' ? json.exportedAt : undefined,
      fromVersion: version,
      sections: BACKUP_SECTIONS.map((s) => ({ label: s.label, incoming: s.count(workspace), current: s.count(current) })),
      warnings,
    },
  }
}
