import { useCustomCss } from '@/features/advanced/useCustomCss'
import { useTabAppearance } from '@/features/advanced/useTabAppearance'
import { useSyncStart } from '@/features/sync/useSyncStart'

/** Page-wide effects that render nothing: the user's stylesheet and the browser tab's title and icon. */
export function GlobalEffects() {
  useCustomCss()
  useTabAppearance()
  useSyncStart()
  return null
}
