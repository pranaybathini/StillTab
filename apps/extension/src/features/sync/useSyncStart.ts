import { useEffect } from 'react'
import { startSync } from './syncEngine'

/** Starts syncing once the page is up, if the user turned it on. Renders nothing. */
export function useSyncStart() {
  useEffect(() => void startSync(), [])
}
