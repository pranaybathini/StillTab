'use client'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

const STEPS = [
  {
    img: 'paper',
    kicker: 'Make it yours',
    title: 'Your photo, your clock, your colours.',
    body: 'Light or dark panels, five accents, eight clock faces and four widget styles. Pick from the photo library, use your own photo or video, or get a new one every day.',
  },
  {
    img: 'hero',
    kicker: 'Small tools',
    title: 'Tasks, notes and focus, right where you look.',
    body: 'Drag widgets anywhere and resize them. They keep clear of the clock and of each other, and wait in the dock when the window is small.',
  },
  {
    img: 'quiet',
    kicker: 'Quiet',
    title: 'Only the time, until you need more.',
    body: 'Quiet shows just the clock over the photo. Move the mouse and everything comes back for a moment.',
  },
  {
    img: 'games',
    kicker: 'Game room',
    title: 'A daily puzzle for the in-between.',
    body: 'A daily Sudoku and a daily word, the same for everyone, plus quick classics. Streaks and best scores, no ads, works offline.',
  },
] as const

/** Text steps scroll by while the product shot beside them stays put and changes with each step. */
export function Showcase() {
  const [active, setActive] = useState(0)
  const reduce = useReducedMotion()
  const refs = useRef<(HTMLDivElement | null)[]>([])
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.step))),
      { rootMargin: '-45% 0px -45% 0px' },
    )
    refs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])
  return (
    <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
      <div>
        {STEPS.map((s, i) => (
          <div
            key={s.img}
            ref={(el) => {
              refs.current[i] = el
            }}
            data-step={i}
            className="grid content-center gap-4 py-10 lg:min-h-[64vh] lg:py-0"
          >
            <p className={`text-sm font-medium transition-colors duration-500 ${active === i ? 'text-accent' : 'text-fg-subtle'}`}>
              {s.kicker}
            </p>
            <h3
              className={`text-3xl leading-tight font-semibold tracking-[-0.03em] transition-opacity duration-500 md:text-4xl ${active === i ? 'opacity-100' : 'lg:opacity-35'}`}
            >
              {s.title}
            </h3>
            <p
              className={`max-w-[46ch] text-lg text-fg-muted transition-opacity duration-500 ${active === i ? 'opacity-100' : 'lg:opacity-35'}`}
            >
              {s.body}
            </p>
            <div className="mt-4 overflow-hidden rounded-2xl shadow-soft ring-1 ring-line lg:hidden">
              <Image src={`/shots/${s.img}.jpg`} alt="" width={2880} height={1800} sizes="100vw" className="h-auto w-full" />
            </div>
          </div>
        ))}
      </div>
      <div className="hidden lg:block">
        <div className="sticky top-[calc(50vh-min(22vw,300px))]">
          <div className="overflow-hidden rounded-[22px] bg-surface shadow-soft ring-1 ring-line">
            <div className="flex h-9 items-center gap-1.5 border-b border-line px-4">
              {[0, 1, 2].map((d) => (
                <span key={d} className="size-2.5 rounded-full bg-fg/15" />
              ))}
              <span className="mx-auto h-5 w-1/3 rounded-full bg-fg/5" />
            </div>
            <div className="relative aspect-[16/10]">
              <AnimatePresence initial={false}>
                <motion.div
                  key={active}
                  className="absolute inset-0"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.6 }}
                >
                  <Image src={`/shots/${STEPS[active]!.img}.jpg`} alt={STEPS[active]!.title} fill sizes="60vw" className="object-cover" />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
