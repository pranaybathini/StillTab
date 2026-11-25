import { useCallback, useState } from 'react'
import { CLOSE_CONFIRM_OVER, planStash, restoreOrder, skippedSummary, type Stash, type StashTab } from '@stilltab/core'
import {
  closeTabs,
  hasTabsPermission,
  inIncognito,
  listWindowTabs,
  openTabs,
  requestTabsPermission,
  type OpenTarget,
} from '@/shared/platform/tabs'
import { useStash } from '@/state/stashStore'

export type StashOptions = { includePinned: boolean; dedupe: boolean; closeAfter: boolean }

/** What the widget is waiting on. `idle` is the normal list view. */
export type Phase =
  | { kind: 'idle' }
  | { kind: 'explain' } // before the browser's permission prompt
  | { kind: 'denied' }
  | { kind: 'confirmClose'; count: number; run: () => Promise<void> }
  | { kind: 'busy' }

export type Notice = { text: string; tone: 'info' | 'error'; undo?: { label: string; run: () => Promise<void> } }

/** The stash/restore/delete operations with their permission, confirmation and undo steps. UI-free. */
export function useStashFlow(options: StashOptions) {
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [notice, setNotice] = useState<Notice | null>(null)
  const store = useStash

  const save = useCallback(
    async (tabs: StashTab[], closableIds: number[], skipped: string, close: boolean) => {
      setPhase({ kind: 'busy' })
      const stash = await store.getState().create(tabs)
      setPhase({ kind: 'idle' })
      if (!stash) return setNotice({ tone: 'error', text: 'Could not save: this device’s extension storage is full. Nothing was closed.' })
      if (close) await closeTabs(closableIds)
      const text = `Stashed ${tabs.length} ${tabs.length === 1 ? 'tab' : 'tabs'}${close ? ' and closed them' : ''}. ${skipped}`.trim()
      setNotice({
        tone: 'info',
        text,
        undo: close
          ? {
              label: 'Undo',
              run: async () => {
                await openTabs(restoreOrder(tabs), 'here')
                await store.getState().remove(stash.id)
                setNotice({ tone: 'info', text: 'Tabs reopened and the stash removed.' })
              },
            }
          : undefined,
      })
    },
    [store],
  )

  const stashWindow = useCallback(async () => {
    setNotice(null)
    setPhase({ kind: 'busy' })
    try {
      const { tabs: raw, incognito } = await listWindowTabs()
      if (incognito) {
        setPhase({ kind: 'idle' })
        return setNotice({ tone: 'error', text: 'Private window: stashing is off here so private browsing is never saved to disk.' })
      }
      const plan = planStash(raw, options)
      const skipped = skippedSummary(plan.skipped)
      if (plan.tabs.length === 0) {
        setPhase({ kind: 'idle' })
        return setNotice({ tone: 'info', text: `Nothing to stash in this window. ${skipped}`.trim() })
      }
      const run = () => save(plan.tabs, plan.closableIds, skipped, options.closeAfter)
      if (options.closeAfter && plan.closableIds.length > CLOSE_CONFIRM_OVER) {
        return setPhase({ kind: 'confirmClose', count: plan.closableIds.length, run })
      }
      await run()
    } catch {
      setPhase({ kind: 'idle' })
      setNotice({ tone: 'error', text: 'Could not read the open tabs. Try again.' })
    }
  }, [options, save])

  /** First click: ask permission with an explanation. Later clicks go straight through. */
  const begin = useCallback(async () => {
    if (inIncognito())
      return setNotice({ tone: 'error', text: 'Private window: stashing is off here so private browsing is never saved to disk.' })
    if (await hasTabsPermission()) return stashWindow()
    setNotice(null)
    setPhase({ kind: 'explain' })
  }, [stashWindow])

  /** Must run straight from the click on "Allow". */
  const allow = useCallback(async () => {
    if (await requestTabsPermission()) return stashWindow()
    setPhase({ kind: 'denied' })
  }, [stashWindow])

  const restore = useCallback(async (tabs: StashTab[], target: OpenTarget) => {
    const ordered = restoreOrder(tabs)
    if (ordered.length === 0) return setNotice({ tone: 'error', text: 'Nothing safe to open in this stash.' })
    const n = await openTabs(ordered, target)
    const sleepy = ordered.length > 25 ? ' They load when you open them.' : ''
    setNotice({ tone: n ? 'info' : 'error', text: n ? `Opened ${n} ${n === 1 ? 'tab' : 'tabs'}.${sleepy}` : 'Could not open tabs here.' })
  }, [])

  const deleteStash = useCallback(
    async (stash: Stash) => {
      const gone = await store.getState().remove(stash.id)
      if (!gone) return
      setNotice({
        tone: 'info',
        text: `Deleted “${stash.name}”.`,
        undo: {
          label: 'Undo',
          run: async () => {
            await store.getState().restoreDeleted(gone.stash, gone.index)
            setNotice(null)
          },
        },
      })
    },
    [store],
  )

  return { phase, setPhase, notice, setNotice, begin, allow, stashWindow, restore, deleteStash }
}
