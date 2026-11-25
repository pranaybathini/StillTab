import type { Metadata } from 'next'
import { AddToChrome } from '@/components/AddToChrome'
import { AdvantageTable } from '@/components/AdvantageTable'
import { ADVANTAGES } from '@/lib/advantages'

export const metadata: Metadata = {
  title: 'Compare',
  description:
    'What Stilltab gives you that most new tab extensions do not: privacy, free layout, screens, built-in tools and daily puzzles.',
}

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <header className="mb-12 grid gap-5">
        <h1 className="max-w-[20ch] font-display text-[clamp(2.4rem,5vw,4rem)] leading-[1.05] tracking-tight">
          What you get here that most new tabs don’t.
        </h1>
        <p className="max-w-[56ch] text-fg-muted">Everything below is in Stilltab today, and almost all of it is free.</p>
      </header>
      <AdvantageTable groups={ADVANTAGES} />
      <div className="mt-14">
        <AddToChrome />
      </div>
    </div>
  )
}
