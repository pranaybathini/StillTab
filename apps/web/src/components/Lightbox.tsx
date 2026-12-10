'use client'
import Image from 'next/image'
import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, X } from '@phosphor-icons/react/dist/ssr'

export type Shot = { src: string; alt: string; width: number; height: number }

/**
 * A screenshot shown large over the page. `index` is the shot on show, or null when closed.
 * Esc and a click outside the picture close it; the arrow keys and buttons step through `shots`.
 */
export function Lightbox({
  shots,
  index,
  onIndex,
  onClose,
}: {
  shots: Shot[]
  index: number | null
  onIndex: (i: number) => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const open = index !== null
  const shot = index === null ? undefined : shots[index]

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
    document.documentElement.style.overflow = open ? 'hidden' : ''
    return () => {
      document.documentElement.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    if (index === null) return
    const on = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && index < shots.length - 1) onIndex(index + 1)
      if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [index, shots.length, onIndex])

  const step =
    'grid size-11 cursor-pointer place-items-center rounded-full bg-white/10 text-white backdrop-blur transition-[background-color,transform] duration-200 hover:bg-white/20 active:scale-95 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-white/10'

  return (
    <dialog
      ref={ref}
      className="st-lightbox"
      aria-label="Screenshot"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {shot && (
        <div className="grid h-full grid-rows-[auto_1fr_auto] gap-3 p-3 sm:p-6" onClick={(e) => e.target === e.currentTarget && onClose()}>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-white/10 pr-4 pl-3 text-sm font-medium backdrop-blur transition-[background-color,transform] duration-200 hover:bg-white/20 active:scale-95"
            >
              <X size={18} weight="bold" aria-hidden /> Close
            </button>
          </div>
          <div className="relative min-h-0" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <Image
              key={shot.src}
              src={shot.src}
              alt={shot.alt}
              fill
              sizes="100vw"
              quality={90}
              priority
              className="rounded-2xl object-contain"
            />
          </div>
          <div className="flex h-11 items-center justify-center gap-3">
            {shots.length > 1 && (
              <>
                <button
                  type="button"
                  className={step}
                  disabled={index === 0}
                  aria-label="Previous screenshot"
                  onClick={() => onIndex((index ?? 0) - 1)}
                >
                  <ArrowLeft size={18} weight="bold" aria-hidden />
                </button>
                <span className="min-w-12 text-center text-sm text-white/70 tabular-nums">
                  {(index ?? 0) + 1} / {shots.length}
                </span>
                <button
                  type="button"
                  className={step}
                  disabled={index === shots.length - 1}
                  aria-label="Next screenshot"
                  onClick={() => onIndex((index ?? 0) + 1)}
                >
                  <ArrowRight size={18} weight="bold" aria-hidden />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </dialog>
  )
}
