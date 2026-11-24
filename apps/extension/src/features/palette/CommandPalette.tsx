import { useEffect, useRef } from 'react'
import { PaletteBody } from './PaletteBody'
import type { PaletteHost } from './types'

type Props = { open: boolean; onOpenChange: (open: boolean) => void; host: PaletteHost }

/**
 * Command palette, opened with Ctrl/Cmd+K. A native modal <dialog>: the browser traps focus, makes the page inert,
 * closes on Escape and returns focus to what had it before. The body (and every source behind it) mounts only while open.
 * `data-st-layer` keeps Studio and the dock from treating clicks here as "outside".
 */
export function CommandPalette({ open, onOpenChange, host }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'k') return
      // Another modal (a confirmation, the widget builder) owns the keyboard while it is up.
      if (!open && document.querySelector('dialog[open]')) return
      e.preventDefault()
      onOpenChange(!open)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      data-st-layer
      aria-label="Command palette"
      onClose={() => onOpenChange(false)}
      onCancel={(e) => {
        e.preventDefault()
        onOpenChange(false)
      }}
      onPointerDown={(e) => {
        if (e.target === ref.current) onOpenChange(false)
      }}
      className="st-surface st-surface-solid st-anim-rise fixed inset-x-0 top-[12vh] m-0 mx-auto w-[min(40rem,calc(100vw-2rem))] overflow-hidden p-0 text-fg backdrop:bg-black/25 backdrop:backdrop-blur-[2px]"
    >
      {open && <PaletteBody host={host} onClose={() => onOpenChange(false)} />}
    </dialog>
  )
}
