import { create } from 'zustand'
import {
  addStash,
  uid,
  emptyStash,
  insertStash,
  makeStash,
  removeStash,
  removeStashTab,
  renameStash,
  type Stash,
  type StashState,
  type StashTab,
} from '@stilltab/core'
import { loadStash, saveStash } from '@/shared/platform/stashStorage'

type StashStore = {
  state: StashState
  loaded: boolean
  /** Set when the last change could not be saved; the change is rolled back. */
  saveError: boolean
  load: () => Promise<void>
  replaceAll: (s: StashState) => Promise<boolean>
  create: (tabs: StashTab[], name?: string) => Promise<Stash | null>
  remove: (id: string) => Promise<{ stash: Stash; index: number } | null>
  restoreDeleted: (stash: Stash, index: number) => Promise<void>
  rename: (id: string, name: string) => Promise<void>
  removeTab: (id: string, index: number) => Promise<void>
}

export const useStash = create<StashStore>((set, get) => {
  /** Apply a change, save it, and roll back if storage refuses (quota). */
  const commit = async (next: StashState): Promise<boolean> => {
    const before = get().state
    set({ state: next, saveError: false })
    if (await saveStash(next)) return true
    set({ state: before, saveError: true })
    return false
  }
  return {
    state: emptyStash(),
    loaded: false,
    saveError: false,
    load: async () => {
      if (!get().loaded) set({ state: await loadStash(), loaded: true })
    },
    replaceAll: (s) => commit(s),
    create: async (tabs, name) => {
      const stash = makeStash(uid(), Date.now(), tabs, name)
      return (await commit(addStash(get().state, stash))) ? stash : null
    },
    remove: async (id) => {
      const index = get().state.sessions.findIndex((s) => s.id === id)
      if (index < 0) return null
      const stash = get().state.sessions[index]
      return (await commit(removeStash(get().state, id))) ? { stash, index } : null
    },
    restoreDeleted: async (stash, index) => void (await commit(insertStash(get().state, stash, index))),
    rename: async (id, name) => void (await commit(renameStash(get().state, id, name))),
    removeTab: async (id, index) => void (await commit(removeStashTab(get().state, id, index))),
  }
})
