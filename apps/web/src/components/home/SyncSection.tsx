'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Check, CloudCheck, Lock } from '@phosphor-icons/react/dist/ssr'
import { Lightbox, type Shot } from '@/components/Lightbox'
import { Reveal } from '@/components/Reveal'

const SHOT: Shot = {
  src: '/setups/work-1-v2.jpg',
  alt: 'The same Stilltab page, with the same photo, theme, clock and widgets, on two computers',
  width: 1440,
  height: 900,
}

const MOVES = ['Photo, theme and clock', 'Shortcuts and widgets', 'Layout and custom CSS']
const STAYS = ['Tasks and notes', 'Uploaded photos', 'Calendar and Todoist links']

/** A device: the real screenshot in a bezel. Opens large when clicked. */
function Device({ kind, label, note, onOpen }: { kind: 'laptop' | 'desktop'; label: string; note: string; onOpen: () => void }) {
  return (
    <figure className="grid justify-items-center gap-4">
      <div className="w-full">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open larger: ${label}`}
          className="group relative block w-full cursor-pointer overflow-hidden rounded-[14px] bg-neutral-900 p-[5px] shadow-[0_24px_60px_rgb(0_0_0/0.35)] ring-1 ring-white/15 transition-transform duration-300 ease-calm hover:-translate-y-1 sm:rounded-[18px] sm:p-[7px]"
        >
          <Image
            src={SHOT.src}
            alt=""
            width={SHOT.width}
            height={SHOT.height}
            sizes="(min-width: 1024px) 460px, 90vw"
            className="h-auto w-full rounded-[10px] sm:rounded-[12px]"
          />
        </button>
        {kind === 'laptop' ? (
          <div
            aria-hidden
            className="mx-auto mt-0 h-2.5 w-full sm:w-[112%] sm:-translate-x-[5.5%] rounded-b-[14px] bg-gradient-to-b from-neutral-700 to-neutral-900 ring-1 ring-white/10"
          />
        ) : (
          <div aria-hidden className="mx-auto grid w-1/3 justify-items-center">
            <div className="h-6 w-6 bg-gradient-to-b from-neutral-800 to-neutral-700" />
            <div className="h-1.5 w-full rounded-full bg-neutral-700" />
          </div>
        )}
      </div>
      <figcaption className="grid justify-items-center gap-0.5 text-center">
        <span className="font-medium">{label}</span>
        <span className="text-sm text-fg-muted">{note}</span>
      </figcaption>
    </figure>
  )
}

export function SyncSection() {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <section aria-labelledby="sync-h" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <Reveal className="mb-14 grid max-w-3xl gap-5">
        <h2 id="sync-h" className="font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-[1.02] text-balance">
          Set it up once. It follows you.
        </h2>
        <p className="max-w-[56ch] text-lg text-fg-muted">
          Turn on sync and your look and layout travel to every computer where you are signed in to Chrome. It uses Chrome’s own sync, so
          there is no Stilltab account and no server. It stays off until you ask.
        </p>
        <Link
          href="/blog/sync"
          className="inline-flex w-fit items-center gap-2 font-medium underline decoration-accent decoration-2 underline-offset-4"
        >
          How sync works <ArrowRight size={16} aria-hidden />
        </Link>
      </Reveal>

      <Reveal className="grid items-center gap-6 lg:grid-cols-[1fr_auto_1fr] lg:gap-10">
        <Device kind="laptop" label="Work laptop" note="Where you set it up" onOpen={() => setOpen(0)} />
        <div aria-hidden className="flex flex-col items-center lg:w-64 lg:flex-row">
          <span className="st-sync-line h-12 w-px lg:h-px lg:w-auto lg:flex-1" />
          <span className="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-medium whitespace-nowrap ring-1 ring-line">
            <CloudCheck size={18} weight="bold" className="text-accent" /> Chrome sync
          </span>
          <span className="st-sync-line h-12 w-px lg:h-px lg:w-auto lg:flex-1" />
        </div>
        <Device kind="desktop" label="Home computer" note="Same page, about a minute later" onOpen={() => setOpen(0)} />
      </Reveal>

      <Reveal className="mt-14 grid gap-8 sm:grid-cols-2">
        <div className="grid content-start gap-3 rounded-3xl bg-surface p-6 ring-1 ring-line">
          <h3 className="flex items-center gap-2 text-lg font-semibold">
            <Check size={18} weight="bold" className="text-accent" aria-hidden /> Goes with you
          </h3>
          <ul className="grid gap-1.5 text-fg-muted">
            {MOVES.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
        <div className="grid content-start gap-3 rounded-3xl bg-surface p-6 ring-1 ring-line">
          <h3 className="flex items-center gap-2 text-lg font-semibold">
            <Lock size={18} weight="bold" className="text-accent" aria-hidden /> Stays on each computer
          </h3>
          <ul className="grid gap-1.5 text-fg-muted">
            {STAYS.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      </Reveal>
      <Lightbox shots={[SHOT]} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
    </section>
  )
}
