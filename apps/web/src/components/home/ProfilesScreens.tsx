'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, MagnifyingGlassPlus } from '@phosphor-icons/react/dist/ssr'
import { MAX_PROFILES, MAX_SCREENS } from '@stilltab/core'
import { Lightbox, type Shot } from '@/components/Lightbox'
import { Reveal } from '@/components/Reveal'

/** One real setup, captured whole from the extension: three profiles, three screens each. */
const SETUP = [
  {
    profile: 'Work',
    line: 'A misty peak and the Midnight theme. Screen 2 swaps the clock for a digital world clock. Screen 3 is stripped back to just widgets.',
    screens: ['Today', 'World clocks', 'Stripped back'],
  },
  {
    profile: 'Study',
    line: 'A green valley and the Paper theme, set low and left with the dock hidden until you reach for it.',
    screens: ['Exam', 'Focus', 'Notes'],
  },
  {
    profile: 'Home',
    line: 'A pink sunset and the Bloom theme. Each screen drops something different, until one is just notes, clocks and Lisbon.',
    screens: ['Today', 'Errands', 'Weekend'],
  },
] as const

const SHOTS: Shot[] = SETUP.flatMap((row) =>
  row.screens.map((screen, i) => ({
    src: `/setups/${row.profile.toLowerCase()}-${i + 1}-v2.jpg`,
    alt: `Stilltab ${row.profile} profile, ${screen} screen`,
    width: 1440,
    height: 900,
  })),
)

export function ProfilesScreens() {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <section aria-labelledby="ps-h" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <Reveal className="mb-12 grid max-w-3xl gap-5">
        <h2 id="ps-h" className="font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-[1.02] text-balance">
          One tab for every part of your life.
        </h2>
        <p className="max-w-[56ch] text-lg text-fg-muted">
          Each profile is a whole workspace with its own photo, widgets, shortcuts, tasks and style. Make up to {MAX_PROFILES}. Inside each,
          up to {MAX_SCREENS} screens give you separate pages of widgets: swipe between them, or drag a widget across.
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
          <Link
            href="/blog/profiles"
            className="inline-flex items-center gap-2 font-medium underline decoration-accent decoration-2 underline-offset-4"
          >
            How profiles work <ArrowRight size={16} aria-hidden />
          </Link>
          <Link
            href="/blog/screens"
            className="inline-flex items-center gap-2 font-medium underline decoration-accent decoration-2 underline-offset-4"
          >
            How screens work <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </Reveal>

      <div className="grid gap-10 lg:gap-12">
        {SETUP.map((row, r) => (
          <Reveal key={row.profile} delay={r * 0.05} className="grid gap-4 lg:grid-cols-[minmax(0,15rem)_1fr] lg:items-center lg:gap-8">
            <div className="grid content-center gap-2">
              <h3 className="text-3xl font-semibold tracking-[-0.03em]">{row.profile}</h3>
              <p className="max-w-[34ch] text-fg-muted">{row.line}</p>
            </div>
            <ul className="grid grid-cols-3 gap-2.5 sm:gap-4">
              {row.screens.map((screen, i) => {
                const n = r * 3 + i
                const s = SHOTS[n]!
                return (
                  <li key={screen}>
                    <button
                      type="button"
                      onClick={() => setOpen(n)}
                      aria-label={`Open larger: ${s.alt}`}
                      className="group relative block aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-xl bg-surface-2 shadow-soft ring-1 ring-line transition-[transform,box-shadow] duration-300 ease-calm hover:-translate-y-1 hover:shadow-[0_18px_40px_rgb(0_0_0/0.18)] active:translate-y-0 sm:rounded-2xl"
                    >
                      <Image
                        src={s.src}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 330px, 30vw"
                        className="object-cover transition-transform duration-500 ease-calm group-hover:scale-[1.03]"
                      />
                      <span
                        aria-hidden
                        className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                      >
                        <MagnifyingGlassPlus size={16} weight="bold" />
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </Reveal>
        ))}
      </div>
      <Lightbox shots={SHOTS} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
    </section>
  )
}
