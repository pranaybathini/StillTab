import { withProfileTransition } from './profileTransition'
import { useProfiles, switchTo } from '@/shared/platform/profilesStorage'
import { useToast } from '@/shared/toast/toastStore'
import { currentWorkspace, useWorkspace } from '@/state/store'

let busy = false

/** Switch to the neighbouring profile (no wrap-around); names it in a toast so the change is never silent. */
export async function stepProfile(dir: -1 | 1): Promise<void> {
  const index = useProfiles.getState().index
  if (!index || busy || index.profiles.length < 2) return
  const at = index.profiles.findIndex((p) => p.id === index.activeId)
  const next = index.profiles[at + dir]
  if (!next) return
  busy = true
  try {
    const r = await withProfileTransition(dir, () => switchTo(next.id, currentWorkspace(), useWorkspace.getState().replaceWorkspace))
    if (r.ok) useToast.getState().show({ message: next.name })
  } finally {
    busy = false
  }
}
