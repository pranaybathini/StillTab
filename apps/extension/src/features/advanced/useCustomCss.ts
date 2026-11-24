import { useEffect } from 'react'
import { useWorkspace } from '@/state/store'
import { applyCustomCss } from './customCss'

export const useCustomCss = (): void => {
  const css = useWorkspace((s) => s.customCss)
  useEffect(() => applyCustomCss(css), [css])
}
