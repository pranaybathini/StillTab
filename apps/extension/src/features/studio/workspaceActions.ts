import type { Snapshot, SnapshotProfiles, SnapshotReason } from '@stilltab/core'
import { customBackground, snapshots } from '@/shared/platform/storage'
import { loadProfiles, resetProfiles, restoreProfiles, snapshotProfiles } from '@/shared/platform/profilesStorage'
import { currentWorkspace, useWorkspace } from '@/state/store'

/** Saves the stored workspace and every other profile, so the step after it can be undone from Earlier versions. */
export const captureSafetyCopy = async (reason: SnapshotReason): Promise<{ ok: boolean; profiles?: SnapshotProfiles }> => {
  await loadProfiles()
  const profiles = await snapshotProfiles()
  return { ok: await snapshots.capture({ reason, profiles }), profiles }
}

/**
 * Reset: all profiles go, one fresh Main remains, the live workspace returns to defaults and the custom
 * photo/video is deleted. A safety copy (workspace + all profiles) is taken first; if it cannot be saved, nothing is touched.
 */
export const resetWorkspace = async (): Promise<boolean> => {
  const copy = await captureSafetyCopy('reset')
  if (!copy.ok) return false
  if (!(await resetProfiles())) return false
  useWorkspace.getState().reset()
  await customBackground.clearAll()
  return true
}

/** Restores a snapshot (and its profiles, if it kept them). Returns an undo that puts things back as they were. */
export const restoreSnapshot = async (
  s: Snapshot,
  workspace: ReturnType<typeof currentWorkspace>,
): Promise<(() => Promise<void>) | null> => {
  const before = await captureSafetyCopy('restore')
  if (!before.ok) return null
  const previous = currentWorkspace()
  if (s.profiles && !(await restoreProfiles(s.profiles))) return null
  useWorkspace.getState().replaceWorkspace(workspace)
  return async () => {
    useWorkspace.getState().replaceWorkspace(previous)
    if (s.profiles && before.profiles) await restoreProfiles(before.profiles)
  }
}
