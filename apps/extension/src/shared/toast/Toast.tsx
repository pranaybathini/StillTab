import { useToast } from './toastStore'

export function Toast() {
  const toast = useToast((s) => s.toast)
  const dismiss = useToast((s) => s.dismiss)
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center">
      {toast && (
        <div key={toast.id} className="st-surface st-anim-rise pointer-events-auto flex items-center gap-4 py-2.5 pr-2.5 pl-4 text-sm">
          <span className="text-fg">{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action!.run()
                dismiss()
              }}
              className="rounded-[10px] bg-surface-sunken px-3 py-1.5 font-medium text-fg hover:bg-surface-hover"
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
