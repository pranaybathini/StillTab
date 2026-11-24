import { useEffect } from 'react'
import { useWorkspace } from '@/state/store'
import { ambience } from './ambience'
import { useFocusRemaining } from './useFocusRemaining'

/** Mounted once at app level so sessions complete even when the widget is closed. */
export function FocusWatcher() {
  const status = useWorkspace((s) => s.focus.status)
  const withFocus = useWorkspace((s) => s.focus.soundWithFocus)
  const complete = useWorkspace((s) => s.completeFocus)
  const remaining = useFocusRemaining()
  useEffect(() => {
    if (status === 'running' && remaining <= 0) {
      complete()
      if (withFocus) ambience.stop()
    }
  }, [status, remaining, complete, withFocus])
  return null
}
