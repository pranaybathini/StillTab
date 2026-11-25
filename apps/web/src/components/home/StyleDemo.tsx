'use client'
import Image from 'next/image'
import { useState } from 'react'

const STYLES = {
  glass: 'bg-black/25 backdrop-blur-xl shadow-[inset_0_0_0_1px_rgb(255_255_255/0.15)]',
  clear: 'bg-transparent shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35)]',
  solid: 'bg-[#f4f4f0] text-[#141714] shadow-lg',
  tinted: 'bg-[#b8d48f]/30 backdrop-blur-xl shadow-[inset_0_0_0_1px_rgb(184_212_143/0.5)]',
} as const
type Style = keyof typeof STYLES

/** Switch the widget style and watch the panel change over a real photo. */
export function StyleDemo() {
  const [style, setStyle] = useState<Style>('glass')
  return (
    <div className="relative isolate grid h-full min-h-[380px] content-between overflow-hidden rounded-[28px] p-6 text-white sm:p-8">
      <Image src="/photos/dolomites.jpg" alt="" fill sizes="(min-width: 1024px) 60vw, 100vw" className="-z-10 object-cover" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/40 via-transparent to-black/50" />
      <div className="grid gap-2">
        <h3 className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">Four widget styles. Try them.</h3>
        <p className="max-w-[40ch] text-white/80">Themes change colours and fonts; how panels sit on your photo is up to you.</p>
      </div>
      <div className="grid items-end gap-5 sm:grid-cols-[1fr_auto]">
        <div
          className={`w-full max-w-[300px] rounded-[22px] p-5 transition-[background-color,box-shadow,color] duration-500 ${STYLES[style]}`}
        >
          <p className="text-sm font-medium">Countdown</p>
          <p className="mt-2 text-4xl font-light tabular-nums">12 days</p>
          <p className={`text-sm ${style === 'solid' ? 'text-black/60' : 'text-white/70'}`}>until Holiday in Lisbon</p>
        </div>
        <div role="radiogroup" aria-label="Widget style" className="flex w-fit gap-1 rounded-full bg-black/35 p-1 backdrop-blur-md">
          {(Object.keys(STYLES) as Style[]).map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={style === s}
              onClick={() => setStyle(s)}
              className="h-9 rounded-full px-4 text-sm font-medium text-white/80 capitalize transition-colors aria-checked:bg-white aria-checked:text-black"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
