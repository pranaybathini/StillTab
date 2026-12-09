import { useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { cn } from '@stilltab/ui'
import { dayKey, QUOTES, quoteIndexForDay, randomQuoteIndex, type QuoteMode } from '@stilltab/core'

const LAST_KEY = 'stilltab.lastQuote'

/** The previous tab's pick, kept outside the workspace: it is a per-browser detail, not user data. */
const readLast = (): number | null => {
  try {
    const n = Number(localStorage.getItem(LAST_KEY))
    return localStorage.getItem(LAST_KEY) === null || !Number.isInteger(n) ? null : n
  } catch {
    return null
  }
}
const writeLast = (i: number) => {
  try {
    localStorage.setItem(LAST_KEY, String(i))
  } catch {
    /* private mode or blocked storage: a repeat is harmless */
  }
}

export function Quote({
  mode,
  author = true,
  align = 'center',
  className,
}: {
  mode: Exclude<QuoteMode, 'off'>
  author?: boolean
  align?: 'center' | 'start'
  className?: string
}) {
  // Chosen once per mount, so the quote does not change while the tab stays open (except across midnight on reload).
  const initial = useMemo(() => {
    if (mode === 'daily') return quoteIndexForDay(QUOTES.length, dayKey())
    const i = randomQuoteIndex(QUOTES.length, readLast())
    writeLast(i)
    return i
  }, [mode])
  const [picked, setPicked] = useState<number | null>(null)
  const [spins, setSpins] = useState(0)
  const index = picked ?? initial
  const quote = QUOTES[index]

  return (
    <figure
      className={cn('st-quote', align === 'center' ? 'mx-auto text-center' : 'mr-auto text-left', className)}
      style={{ textShadow: 'var(--st-canvas-shadow, 0 1px 12px rgb(0 0 0 / 0.45))' }}
    >
      <blockquote className="text-[1.05rem] font-medium leading-[1.55] text-canvas [text-wrap:balance]">
        {'\u201C'}
        {quote.text}
        {'\u201D'}
      </blockquote>
      <figcaption
        className={cn(
          'mt-2 flex items-center gap-1.5 text-[0.8rem] font-normal tracking-wide text-canvas-muted',
          align === 'center' ? 'justify-center' : 'justify-start',
        )}
      >
        {author && (
          <span>
            {'\u2014'} {quote.author}
          </span>
        )}
        <button
          type="button"
          aria-label="Show another quote"
          title="Show another quote"
          onClick={() => {
            setPicked(randomQuoteIndex(QUOTES.length, index))
            setSpins((n) => n + 1)
          }}
          className="grid size-6 place-items-center rounded-full opacity-60 transition-[opacity,background-color] hover:bg-canvas-chip hover:opacity-100 focus-visible:opacity-100"
        >
          <RefreshCw
            size={12}
            strokeWidth={2}
            aria-hidden
            className="transition-transform duration-500 ease-calm motion-reduce:transition-none"
            style={{ transform: `rotate(${spins * 360}deg)` }}
          />
        </button>
      </figcaption>
    </figure>
  )
}
