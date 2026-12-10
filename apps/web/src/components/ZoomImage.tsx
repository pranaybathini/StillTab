'use client'
import Image from 'next/image'
import { useState } from 'react'
import { ArrowsOut } from '@phosphor-icons/react/dist/ssr'
import { Lightbox, type Shot } from './Lightbox'

/** A screenshot that opens large when clicked. The pointer is a hand, and a small corner icon says so. */
export function ZoomImage({
  shot,
  className = '',
  priority = false,
  sizes,
}: {
  shot: Shot
  className?: string
  priority?: boolean
  sizes?: string
}) {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(0)}
        aria-label={`Open larger: ${shot.alt}`}
        className={`group relative block w-full cursor-pointer ${className}`}
      >
        <Image
          src={shot.src}
          alt={shot.alt}
          width={shot.width}
          height={shot.height}
          sizes={sizes}
          priority={priority}
          className="h-auto w-full"
        />
        <span
          aria-hidden
          className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <ArrowsOut size={16} weight="bold" />
        </span>
      </button>
      <Lightbox shots={[shot]} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
    </>
  )
}
