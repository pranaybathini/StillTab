import { useEffect } from 'react'
import { MAX_PROFILES, type ProfileError } from '@stilltab/core'
import { withProfileTransition } from './profileTransition'
import { createProfile, deleteProfile, loadProfiles, renameProfileTo, switchTo, useProfiles } from '@/shared/platform/profilesStorage'
import { useToast } from '@/shared/toast/toastStore'
import { currentWorkspace, useWorkspace } from '@/state/store'

const MESSAGES: Record<ProfileError, string> = {
  name: 'Use 1 to 24 characters for the name',
  limit: `You can have up to ${MAX_PROFILES} profiles`,
  missing: 'That profile no longer exists',
  last: 'You need at least one profile',
  active: 'Switch to another profile before deleting this one',
  write: 'Could not save. Your device storage may be full',
}

/** Profile state plus the actions the UI needs. Loads the index on first use. */
export function useProfileActions() {
  const index = useProfiles((s) => s.index)
  const replace = useWorkspace((s) => s.replaceWorkspace)
  useEffect(() => void loadProfiles(), [])

  const report = (r: { ok: boolean; error?: ProfileError }) => {
    if (!r.ok && r.error) useToast.getState().show({ message: MESSAGES[r.error] })
    return r.ok
  }

  return {
    index,
    switchTo: async (id: string) => {
      const list = index?.profiles ?? []
      const dir = list.findIndex((p) => p.id === id) >= list.findIndex((p) => p.id === index?.activeId) ? 1 : -1
      return report(await withProfileTransition(dir, () => switchTo(id, currentWorkspace(), replace)))
    },
    rename: async (id: string, name: string) => report(await renameProfileTo(id, name)),
    remove: async (id: string) => report(await deleteProfile(id)),
    /** Creates and switches to the new profile. */
    create: async (name: string, mode: 'fresh' | 'duplicate') => {
      const r = await createProfile(name, mode, currentWorkspace())
      if (!report(r) || !r.ok || !r.id) return false
      return report(await switchTo(r.id, currentWorkspace(), replace))
    },
  }
}
