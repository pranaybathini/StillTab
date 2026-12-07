import { create } from 'zustand'

type Toast = {
  id: number
  message: string
  action?: { label: string; run: () => void }
  /** Called when the toast times out or is replaced without its action being used. */
  onExpire?: () => void
}
type ToastStore = { toast?: Toast; show: (t: Omit<Toast, 'id'>) => void; dismiss: () => void }

// A toast with an action (Undo) stays long enough to be read and used.
const lifetime = (t: Omit<Toast, 'id'>) => (t.action ? 8000 : 5000)

let timer: number | undefined
export const useToast = create<ToastStore>((set) => ({
  toast: undefined,
  show: (t) => {
    window.clearTimeout(timer)
    set({ toast: { ...t, id: Date.now() } })
    timer = window.setTimeout(() => {
      set({ toast: undefined })
      t.onExpire?.()
    }, lifetime(t))
  },
  dismiss: () => {
    window.clearTimeout(timer)
    set({ toast: undefined })
  },
}))
