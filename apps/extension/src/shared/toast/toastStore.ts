import { create } from 'zustand'

type Toast = { id: number; message: string; action?: { label: string; run: () => void } }
type ToastStore = { toast?: Toast; show: (t: Omit<Toast, 'id'>) => void; dismiss: () => void }

let timer: number | undefined
export const useToast = create<ToastStore>((set) => ({
  toast: undefined,
  show: (t) => {
    window.clearTimeout(timer)
    set({ toast: { ...t, id: Date.now() } })
    timer = window.setTimeout(() => set({ toast: undefined }), 5000)
  },
  dismiss: () => set({ toast: undefined }),
}))
