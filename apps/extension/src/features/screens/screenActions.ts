import {
  activateScreen,
  addScreen,
  moveScreen,
  moveWidgetToScreen,
  nextScreen,
  prevScreen,
  removeScreen,
  renameScreen,
  uid,
  type ScreenState,
  type WidgetId,
} from '@stilltab/core'
import { useWorkspace } from '@/state/store'
import { directionTo, withScreenTransition } from './screenTransition'

/**
 * Screen changes, wired to the store. The rules are pure functions in
 * `@stilltab/core/screens`; each action here applies one to the current state.
 */
const apply = (fn: (s: ScreenState) => ScreenState) => useWorkspace.setState((s) => fn(s))

export const screenActions = {
  add: (name?: string) => {
    const id = uid()
    apply((s) => addScreen(s, id, name))
    return id
  },
  activate: (id: string) => void withScreenTransition(directionTo(id), () => apply((s) => activateScreen(s, id))),
  remove: (id: string) => apply((s) => removeScreen(s, id)),
  rename: (id: string, name: string) => apply((s) => renameScreen(s, id, name)),
  /** Sends a widget on this screen to another one. */
  sendWidget: (id: WidgetId, screenId: string) => apply((s) => moveWidgetToScreen(s, id, screenId)),
  move: (id: string, dir: -1 | 1) => apply((s) => moveScreen(s, id, dir)),
  /** Step to the neighbouring screen; does nothing at either end. */
  step: (dir: -1 | 1) => {
    const s = useWorkspace.getState()
    const id = dir > 0 ? nextScreen(s) : prevScreen(s)
    if (id) void withScreenTransition(dir, () => apply((x) => activateScreen(x, id)))
  },
}
