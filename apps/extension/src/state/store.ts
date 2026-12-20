import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  createWorkspace,
  focus,
  mergeWorkspace,
  migrate,
  shortcuts,
  tasks,
  uid,
  WORKSPACE_VERSION,
  allPinned,
  placePinned,
  prunePlacements,
  enableAndPin,
  isInstanceId,
  makeInstanceId,
  clearWidgetData,
  writeWidgetData,
  type MultiWidgetId,
  reconcileScreens,
  type Placement,
  nudgePinned,
  toggleEnabled,
  restoreWidget,
  togglePinned,
  type FocusMode,
  type PinSide,
  type Shortcut,
  type WeatherState,
  type WidgetId,
  type Workspace,
} from '@stilltab/core'
import { syncFocusAlarm } from '@/shared/platform/alarms'
import { loadProfiles } from '@/shared/platform/profilesStorage'
import {
  customBackground,
  connectWorkspace,
  onExternalWorkspaceChange,
  probeStorage,
  WORKSPACE_KEY,
  workspaceStorage,
} from '@/shared/platform/storage'

export type { Workspace }
export { allPinned }

/**
 * The persisted workspace plus the actions that change it. The rules live in
 * `@stilltab/core` as pure functions; this file only wires them to state, so
 * the same rules can later run in the service worker or on the website.
 */
type Actions = {
  set: <K extends keyof Workspace>(key: K, value: Workspace[K]) => void
  patchWeather: (patch: Partial<WeatherState>) => void
  patchFocus: (patch: Partial<Workspace['focus']>) => void
  patchBreathe: (patch: Partial<Workspace['breathe']>) => void
  reset: () => void
  /** Replaces the whole workspace (backup import, undo). */
  replaceWorkspace: (w: Workspace) => void
  // widgets
  toggleWidget: (id: WidgetId) => void
  /** Turns a widget off and returns the undo. */
  removeWidget: (id: WidgetId) => () => void
  togglePinned: (id: WidgetId) => void
  /** Turns a widget on and pins it to the page (the picker and dock click). */
  enablePin: (id: WidgetId) => void
  /** Adds another copy of a widget that can appear more than once, pinned; `data` seeds its bucket. Returns its id. */
  addCopy: (base: MultiWidgetId, data?: Record<string, unknown>) => WidgetId
  placePinned: (id: WidgetId, side: PinSide, index: number) => void
  /** Free placement on the canvas; `clearPlacement` returns the widget to its column. */
  setPlacement: (id: WidgetId, p: Placement) => void
  clearPlacement: (id: WidgetId) => void
  movePinned: (id: WidgetId, dir: -1 | 1) => void
  // shortcuts
  saveShortcut: (s: Omit<Shortcut, 'id'> & { id?: string }) => void
  removeShortcut: (id: string) => void
  restoreShortcut: (s: Shortcut, index: number) => void
  moveShortcut: (id: string, toIndex: number) => void
  // tasks
  addTask: (title: string) => void
  toggleTask: (id: string) => void
  renameTask: (id: string, title: string) => void
  removeTask: (id: string) => void
  clearDone: () => void
  // focus
  startFocus: (mode?: FocusMode) => void
  pauseFocus: () => void
  resumeFocus: () => void
  resetFocus: () => void
  completeFocus: () => void
  setFocusMode: (mode: FocusMode) => void
  setFocusTask: (taskId?: string) => void
  setFocusMinutes: (minutes: number) => void
}

export const useWorkspace = create<Workspace & Actions>()(
  persist(
    (set, get) => ({
      ...createWorkspace(),

      set: (key, value) => set({ [key]: value } as Partial<Workspace>),
      patchWeather: (patch) => set((s) => ({ weather: { ...s.weather, ...patch } })),
      patchFocus: (patch) => set((s) => ({ focus: { ...s.focus, ...patch } })),
      patchBreathe: (patch) => set((s) => ({ breathe: { ...s.breathe, ...patch } })),
      reset: () => set(createWorkspace()),
      replaceWorkspace: (w) => set(w),

      toggleWidget: (id) =>
        set((s) => {
          const next = withPlacementsPruned(s, toggleEnabled(s, id))
          // A copy exists only while it is on: turning it off removes it and its data.
          return isInstanceId(id) && !next.enabled.includes(id) ? { ...next, widgetData: clearWidgetData(s.widgetData, id) } : next
        }),
      removeWidget: (id) => {
        const before = get()
        if (before.enabled.includes(id)) before.toggleWidget(id)
        return () =>
          set((s) => {
            const next = restoreWidget(s, before, id)
            return next === s ? {} : { ...next, screens: reconcileScreens({ ...next, screens: s.screens }) }
          })
      },
      enablePin: (id) => set((s) => withPlacementsPruned(s, enableAndPin(s, id))),
      addCopy: (base, data) => {
        const id = makeInstanceId(base, uid())
        set((s) => {
          let widgetData = s.widgetData
          for (const [k, v] of Object.entries(data ?? {})) widgetData = writeWidgetData(widgetData, id, k, v)
          return { ...withPlacementsPruned(s, enableAndPin(s, id)), widgetData }
        })
        return id
      },
      togglePinned: (id) => set((s) => withPlacementsPruned(s, togglePinned(s, id))),
      setPlacement: (id, p) => set((s) => ({ placements: { ...s.placements, [id]: p } })),
      clearPlacement: (id) => set((s) => ({ placements: Object.fromEntries(Object.entries(s.placements).filter(([k]) => k !== id)) })),
      placePinned: (id, side, index) => set((s) => ({ pinned: placePinned(s.pinned, id, side, index) })),
      movePinned: (id, dir) => set((s) => ({ pinned: nudgePinned(s.pinned, id, dir) })),

      saveShortcut: (draft) => set((s) => ({ shortcuts: shortcuts.save(s.shortcuts, draft, uid) })),
      removeShortcut: (id) => set((s) => ({ shortcuts: shortcuts.remove(s.shortcuts, id) })),
      restoreShortcut: (sc, index) => set((s) => ({ shortcuts: shortcuts.restore(s.shortcuts, sc, index) })),
      moveShortcut: (id, toIndex) => set((s) => ({ shortcuts: shortcuts.move(s.shortcuts, id, toIndex) })),

      addTask: (title) => set((s) => ({ tasks: tasks.add(s.tasks, title, uid(), Date.now()) })),
      toggleTask: (id) => set((s) => ({ tasks: tasks.toggle(s.tasks, id, Date.now()) })),
      renameTask: (id, title) => set((s) => ({ tasks: tasks.rename(s.tasks, id, title) })),
      removeTask: (id) => set((s) => ({ tasks: tasks.remove(s.tasks, id), focus: focus.detachTask(s.focus, id) })),
      clearDone: () => set((s) => ({ tasks: tasks.clearDone(s.tasks) })),

      startFocus: (mode) => set((s) => ({ focus: focus.start(s.focus, Date.now(), mode) })),
      pauseFocus: () => set((s) => ({ focus: focus.pause(s.focus, Date.now()) })),
      resumeFocus: () => set((s) => ({ focus: focus.resume(s.focus, Date.now()) })),
      resetFocus: () => set((s) => ({ focus: focus.reset(s.focus) })),
      // Idempotent: no-op unless the session is running and due, so page and worker never double count.
      completeFocus: () => set({ focus: focus.completeIfDue(get().focus, Date.now()) }),
      setFocusMode: (mode) => set((s) => ({ focus: focus.setMode(s.focus, mode) })),
      setFocusTask: (taskId) => set((s) => ({ focus: { ...s.focus, taskId } })),
      setFocusMinutes: (minutes) => set((s) => ({ focus: focus.setMinutes(s.focus, minutes, Date.now()) })),
    }),
    {
      name: WORKSPACE_KEY,
      version: WORKSPACE_VERSION,
      storage: createJSONStorage(() => workspaceStorage),
      migrate: (persisted, version) => migrate(persisted, version) as unknown as Workspace & Actions,
      merge: (persisted, current) => ({ ...current, ...mergeWorkspace(persisted, current) }),
      partialize: (s) => workspaceData(s),
    },
  ),
)

/** A widget that leaves the page also loses its canvas placement. */
const withPlacementsPruned = (s: Workspace, next: Pick<Workspace, 'enabled' | 'pinned'>) => ({
  ...next,
  // A widget lives on one screen: pinning it here (or turning it off) takes it off the others.
  screens: reconcileScreens({ ...next, screens: s.screens }),
  placements: prunePlacements(
    s.placements,
    allPinned(next.pinned).filter((id) => next.enabled.includes(id)),
  ),
})

/** The user's data without the action functions. */
const workspaceData = (s: Workspace & Actions): Workspace =>
  Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function')) as Workspace

export const currentWorkspace = (): Workspace => workspaceData(useWorkspace.getState())

/**
 * Storage is asynchronous, so the page must not render until the saved
 * workspace is loaded; otherwise it flashes defaults and could save over real data.
 */
export const startStore = async (): Promise<boolean> => {
  const firstRun = (await workspaceStorage.getItem(WORKSPACE_KEY)) === null
  const { persist } = useWorkspace
  await probeStorage()
  if (!persist.hasHydrated())
    await new Promise<void>((done) => {
      persist.onFinishHydration(() => done())
      if (persist.hasHydrated()) done()
    })
  // The profile index first: it says whose photo and video to load.
  await loadProfiles()
  await customBackground.load()
  // Another new-tab page (or the service worker) changed the workspace: pick it up instead of overwriting it later.
  connectWorkspace({
    current: () => JSON.stringify({ state: workspaceData(useWorkspace.getState()), version: WORKSPACE_VERSION }),
    adopt: (json) => {
      const saved = JSON.parse(json) as { state?: unknown; version?: unknown }
      // A different schema version needs the full migration path: reload from storage instead.
      if (saved.version !== WORKSPACE_VERSION) return void persist.rehydrate()
      useWorkspace.setState((cur) => ({ ...cur, ...mergeWorkspace(saved.state, cur) }))
    },
  })
  onExternalWorkspaceChange()
  // Keep the service worker's alarm in step with the timer (start/pause/resume/reset/complete/setMinutes).
  let alarm: number | undefined = Symbol() as unknown as number
  const sync = (f: Workspace['focus']) => {
    const at = focus.alarmAt(f)
    if (at !== alarm) syncFocusAlarm((alarm = at))
  }
  sync(useWorkspace.getState().focus)
  useWorkspace.subscribe((s) => sync(s.focus))
  return firstRun
}
