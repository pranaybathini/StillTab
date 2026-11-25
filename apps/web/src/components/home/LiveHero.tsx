'use client'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { MagnifyingGlass, Pause, Play } from '@phosphor-icons/react'
import { AddToChrome } from '../AddToChrome'

export const HERO_PHOTOS = [
  { id: 'lake-dusk', name: 'Violet lake' },
  { id: 'dolomites', name: 'Dolomites' },
  { id: 'pine-sunset', name: 'Pine sunset' },
  { id: 'above-clouds', name: 'Above the clouds' },
  { id: 'galaxy', name: 'Galaxy' },
] as const

const greeting = (h: number) => (h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening')

/** The time, rendered only after mount so the server and the visitor's clock never disagree. */
function useNow() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const t = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(t)
  }, [])
  return now
}

const glass = 'rounded-[22px] bg-black/25 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] backdrop-blur-xl'

/** The home page opens as a working Stilltab: the clock ticks, tasks tick off, the timer runs, the photo changes. */
export function LiveHero() {
  const now = useNow()
  const reduce = useReducedMotion()
  const [photo, setPhoto] = useState(0)
  const [tasks, setTasks] = useState([
    { t: 'Reply to Maya about Saturday', done: false },
    { t: 'Book the dentist', done: true },
    { t: 'Ten minutes of reading', done: false },
  ])
  const [left, setLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  useEffect(() => {
    if (!running) return
    const t = window.setInterval(() => setLeft((s) => (s > 0 ? s - 1 : 0)), 1000)
    return () => window.clearInterval(t)
  }, [running])

  const hh = now ? String(now.getHours()).padStart(2, '0') : '--'
  const mm = now ? String(now.getMinutes()).padStart(2, '0') : '--'
  const date = now?.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <section aria-label="Stilltab, live" className="relative isolate -mt-16 h-[100dvh] min-h-[680px] overflow-hidden text-white">
      <AnimatePresence initial={false}>
        <motion.div
          key={HERO_PHOTOS[photo]!.id}
          className="absolute inset-0 -z-20"
          initial={{ opacity: 0, scale: reduce ? 1 : 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 1.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <Image src={`/photos/${HERO_PHOTOS[photo]!.id}.jpg`} alt="" fill priority={photo === 0} sizes="100vw" className="object-cover" />
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.35),rgb(0_0_0/0.05)_35%,rgb(0_0_0/0.2)_60%,rgb(0_0_0/0.75))]" />

      {/* The product: clock, greeting and search, centred as in the extension. */}
      <div className="mx-auto grid h-full max-w-7xl grid-rows-[1fr_auto] px-4 pt-24 pb-8 sm:px-6 lg:pb-12">
        <div className="grid content-start justify-items-center gap-3 pt-[4vh] text-center">
          <p className="text-sm text-white/85 [text-shadow:0_1px_12px_rgb(0_0_0/0.35)] sm:text-base" suppressHydrationWarning>
            {date ?? ' '}
          </p>
          <p
            aria-label="The current time"
            className="text-[clamp(5.5rem,15vw,11rem)] leading-[0.9] font-extralight tracking-[-0.04em] tabular-nums [text-shadow:0_2px_30px_rgb(0_0_0/0.25)]"
          >
            {hh}
            <span className="opacity-70">:</span>
            {mm}
          </p>
          <p className="text-xl font-medium [text-shadow:0_1px_16px_rgb(0_0_0/0.4)] sm:text-2xl">{now ? greeting(now.getHours()) : ' '}</p>
          <div
            className={`${glass} mt-4 hidden h-12 w-[min(34rem,90vw)] items-center gap-3 rounded-full px-5 text-left text-white/70 sm:flex`}
          >
            <MagnifyingGlass size={18} aria-hidden />
            <span className="text-[15px]">Search Google or type a site</span>
          </div>
        </div>

        {/* Marketing line, bottom left; live widgets, right. */}
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          <div className="grid max-w-xl gap-5">
            <h1 className="text-[clamp(2.2rem,4.6vw,3.9rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-balance">
              The calm new tab for Chrome.
            </h1>
            <p className="max-w-[44ch] text-base text-white/80 sm:text-lg">
              A beautiful photo, the time, and the small tools you use every day. No account, no tracking. This page is a live preview: try
              it.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <AddToChrome onPhoto />
              <a
                href="#features"
                className="inline-flex h-12 items-center rounded-full px-5 text-white/90 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35)] backdrop-blur-md hover:bg-white/10"
              >
                See what it does
              </a>
            </div>
          </div>

          <div className="hidden gap-3 lg:grid lg:w-[300px]">
            <div className={`${glass} p-4`}>
              <p className="mb-2 text-sm font-medium">Tasks</p>
              <ul className="grid gap-1">
                {tasks.map((k, i) => (
                  <li key={k.t}>
                    <button
                      type="button"
                      onClick={() => setTasks((ts) => ts.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))}
                      className="flex w-full items-center gap-3 rounded-xl px-1.5 py-1.5 text-left text-sm hover:bg-white/10"
                      aria-pressed={k.done}
                    >
                      <span
                        className={`grid size-[18px] shrink-0 place-items-center rounded-full border transition-colors ${k.done ? 'border-[#b8d48f] bg-[#b8d48f]' : 'border-white/50'}`}
                      >
                        {k.done && <span className="size-1.5 rounded-full bg-black/70" />}
                      </span>
                      <span className={k.done ? 'text-white/50 line-through' : ''}>{k.t}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`${glass} flex items-center justify-between p-4`}>
              <div>
                <p className="text-sm font-medium">Focus</p>
                <p className="text-3xl font-light tabular-nums">
                  {String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                aria-label={running ? 'Pause focus' : 'Start focus'}
                className="grid size-11 place-items-center rounded-full bg-[#b8d48f] text-black transition-transform active:scale-95"
              >
                {running ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
              </button>
            </div>
            <div className={`${glass} flex items-center gap-2 p-2`} role="radiogroup" aria-label="Background photo">
              {HERO_PHOTOS.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={photo === i}
                  aria-label={p.name}
                  title={p.name}
                  onClick={() => setPhoto(i)}
                  className={`relative h-10 flex-1 overflow-hidden rounded-xl transition-[box-shadow,opacity] ${photo === i ? 'shadow-[0_0_0_2px_white]' : 'opacity-70 hover:opacity-100'}`}
                >
                  <Image src={`/photos/${p.id}.jpg`} alt="" fill sizes="56px" className="object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
