import { buildExport } from '@stilltab/core'
import { currentWorkspace } from '@/state/store'
import { useStash } from '@/state/stashStore'
import { useArcade } from '@/state/arcadeStore'

/** Serialises the workspace, plus tab stash sessions and game progress (each kept under its own key), in the documented export format. */
export const exportWorkspace = async (): Promise<string> => {
  await useStash.getState().load()
  return JSON.stringify(buildExport(currentWorkspace(), new Date(), useStash.getState().state, useArcade.getState().state), null, 2)
}

/** Triggers a browser download of the current workspace as JSON. */
export const downloadBackup = async (): Promise<void> => {
  const blob = new Blob([await exportWorkspace()], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `stilltab-workspace-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}
