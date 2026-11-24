import { useEffect } from 'react'
import { DEFAULT_TAB_TITLE, focus as timer, formatTabTitle } from '@stilltab/core'
import { useNow } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { renderTabIcon, setTabIcon } from './tabIcon'

/**
 * Keeps the browser tab's title and icon in step with the settings. Ticks once a second only while a
 * countdown is shown, once a minute otherwise (the clock icon needs the minute); the DOM is touched
 * only when the value actually changes, so the tab never flickers.
 */
export const useTabAppearance = (): void => {
  const title = useWorkspace((s) => s.tabTitle)
  const icon = useWorkspace((s) => s.tabIcon)
  const emoji = useWorkspace((s) => s.tabEmoji)
  const showsTimer = useWorkspace((s) => s.tabTitleShowsTimer)
  const glyph = useWorkspace((s) => s.tabGlyph)
  const tileColor = useWorkspace((s) => s.tabTileColor)
  const hour12 = useWorkspace((s) => s.hour12)
  const focus = useWorkspace((s) => s.focus)
  const countdown = showsTimer && focus.status === 'running'
  const now = useNow(countdown ? 1000 : 60_000)

  const remaining = countdown ? timer.remainingMs(focus, now.getTime()) : undefined
  const text = formatTabTitle(title.trim() || DEFAULT_TAB_TITLE, remaining)
  useEffect(() => {
    if (document.title !== text) document.title = text
  }, [text])

  // The icon depends on the minute only for the clock style.
  const minute = icon === 'clock' ? Math.floor(now.getTime() / 60_000) : 0
  useEffect(() => {
    if (icon === 'default') return setTabIcon(undefined)
    setTabIcon(renderTabIcon({ kind: icon, emoji, glyph, tileColor, title, now: new Date(), hour12 }))
  }, [icon, emoji, glyph, tileColor, title, hour12, minute])
}
