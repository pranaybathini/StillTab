import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './Button'

type Props = { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }

/** Native <dialog>: focus trapping, Escape and inert background come for free. */
export function Dialog({ open, onClose, title, children, footer }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onPointerDown={(e) => {
        if (e.target === ref.current) onClose()
      }}
      aria-labelledby="dialog-title"
      className="st-surface st-surface-solid st-anim-rise m-auto w-[min(26rem,calc(100vw-2rem))] p-0 backdrop:backdrop-blur-[2px]"
    >
      {open && (
        <div className="grid gap-5 p-6">
          <header className="flex items-center justify-between">
            <h2 id="dialog-title" className="text-md font-semibold text-fg">
              {title}
            </h2>
            <IconButton label="Close" size="sm" onClick={onClose} className="-mr-2">
              <X size={16} />
            </IconButton>
          </header>
          {children}
          {footer && <footer className="flex justify-end gap-2 pt-1">{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}
