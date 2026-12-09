import { create } from 'zustand'

/**
 * Whether the last forecast request failed, and a counter that asks the sync hook to try again.
 * Kept out of the saved workspace: it describes this moment, not the user's data.
 */
export const useWeatherStatus = create<{ failed: boolean; attempt: number; setFailed: (v: boolean) => void; retry: () => void }>((set) => ({
  failed: false,
  attempt: 0,
  setFailed: (failed) => set({ failed }),
  retry: () => set((s) => ({ attempt: s.attempt + 1 })),
}))
