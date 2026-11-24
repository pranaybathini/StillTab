import { focus as timer } from '@stilltab/core'
import { useNow } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'

/** Remaining ms for the current session, derived from timestamps. */
export const useFocusRemaining = (): number => {
  const focus = useWorkspace((s) => s.focus)
  const now = useNow(1000)
  return timer.remainingMs(focus, now.getTime())
}
