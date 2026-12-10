'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useId, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, MagnifyingGlass } from '@phosphor-icons/react/dist/ssr'
import { Reveal } from '@/components/Reveal'
import { FEATURES, GROUPS, featuresIn, shotSize, shotSrc, type GroupId } from '@/content'

/** Every feature as a browsable set: pick what you want to do, or type a word. Each card opens its guide. */
export function FeatureIndex() {
  const [group, setGroup] = useState<GroupId>(GROUPS[0]!.id)
  const [q, setQ] = useState('')
  const reduce = useReducedMotion()
  const id = useId()
  const query = q.trim().toLowerCase()
  const shown = useMemo(
    () => (query ? FEATURES.filter((f) => `${f.name} ${f.keyword} ${f.description}`.toLowerCase().includes(query)) : featuresIn(group)),
    [query, group],
  )
  const active = GROUPS.find((g) => g.id === group)!

  return (
    <section aria-labelledby="fi-h" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <Reveal className="mb-10 grid max-w-3xl gap-4">
        <h2 id="fi-h" className="font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-[1.02] text-balance">
          Find the thing you wish your new tab did.
        </h2>
        <p className="max-w-[56ch] text-lg text-fg-muted">
          {FEATURES.length} features, each with a short guide. Pick what you want to do, or search.
        </p>
      </Reveal>

      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Feature groups"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {GROUPS.map((g) => {
            const on = !query && g.id === group
            return (
              <button
                key={g.id}
                role="tab"
                type="button"
                aria-selected={on}
                aria-controls={`${id}-panel`}
                onClick={() => {
                  setQ('')
                  setGroup(g.id)
                }}
                className={`inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-[0.95rem] font-medium whitespace-nowrap ring-1 transition-[background-color,color,transform] duration-200 ease-calm active:scale-[0.97] ${on ? 'bg-fg text-bg ring-fg' : 'bg-surface text-fg-muted ring-line hover:text-fg'}`}
              >
                {g.name}
                <span className={`text-xs tabular-nums ${on ? 'text-bg/60' : 'text-fg-subtle'}`}>{featuresIn(g.id).length}</span>
              </button>
            )
          })}
        </div>
        <label className="relative block w-full lg:w-72">
          <span className="sr-only">Search features</span>
          <MagnifyingGlass size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-fg-subtle" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search: timer, photo, backup…"
            className="h-11 w-full rounded-full bg-surface pr-4 pl-11 text-[0.95rem] ring-1 ring-line outline-none placeholder:text-fg-subtle focus-visible:ring-2 focus-visible:ring-accent"
          />
        </label>
      </div>

      <p className="mb-6 max-w-[60ch] text-fg-muted" aria-live="polite">
        {query ? `${shown.length} ${shown.length === 1 ? 'match' : 'matches'} for “${q.trim()}”` : active.intro}
      </p>

      <div id={`${id}-panel`} role="tabpanel">
        <AnimatePresence mode="wait" initial={false}>
          <motion.ul
            key={query ? `q:${query}` : group}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4"
          >
            {shown.map((f) => {
              const { width, height } = shotSize(f.slug)
              return (
                <li key={f.slug}>
                  <Link
                    href={`/blog/${f.slug}`}
                    className="group grid h-full content-start overflow-hidden rounded-2xl bg-surface ring-1 ring-line transition-[transform,box-shadow] duration-300 ease-calm hover:-translate-y-1 hover:shadow-soft active:translate-y-0"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-surface-2">
                      <Image
                        src={shotSrc(f.slug)}
                        alt=""
                        width={width}
                        height={height}
                        sizes="(min-width: 1024px) 290px, (min-width: 768px) 30vw, 45vw"
                        className="size-full object-cover object-top transition-transform duration-500 ease-calm group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="grid gap-1 p-3.5 sm:p-4">
                      <span className="flex items-center justify-between gap-2 font-semibold tracking-[-0.01em]">
                        {f.name}
                        <ArrowRight
                          size={14}
                          aria-hidden
                          className="shrink-0 -translate-x-1 opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0 group-hover:opacity-100"
                        />
                      </span>
                      <span className="line-clamp-2 text-sm leading-snug text-fg-muted">{f.description}</span>
                    </div>
                  </Link>
                </li>
              )
            })}
          </motion.ul>
        </AnimatePresence>
        {shown.length === 0 && (
          <p className="py-10 text-fg-muted">
            Nothing matches that. Try a shorter word, or browse the{' '}
            <Link href="/blog" className="underline decoration-accent decoration-2 underline-offset-4">
              full list of guides
            </Link>
            .
          </p>
        )}
      </div>

      <div className="mt-12">
        <Link
          href="/blog"
          className="inline-flex h-12 items-center rounded-full bg-fg px-6 font-medium text-bg transition-transform duration-200 ease-calm hover:-translate-y-px active:translate-y-px"
        >
          Read all the guides
        </Link>
      </div>
    </section>
  )
}
