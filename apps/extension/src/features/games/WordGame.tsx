import { useCallback, useEffect, useState } from 'react'
import { Copy, Delete } from 'lucide-react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { dailyDone, loadDay, markDaily, saveDay, today } from './daily'
import { bestScore, offerScore } from './best'
import { GameBar } from './GameBar'

const { wordguess: wg } = games
const ROWS_KB = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']
const TILE: Record<games.wordguess.Mark | 'blank', string> = {
  hit: 'bg-accent text-accent-fg',
  near: 'bg-[#d6b05a] text-[#2a2208]',
  miss: 'bg-fg/20 text-fg-muted',
  blank: 'bg-surface-sunken text-fg',
}
const EMOJI = { hit: '🟩', near: '🟨', miss: '⬛' } as const

export function WordGame({ daily }: { daily?: boolean }) {
  const [isDaily, setIsDaily] = useState(!!daily)
  const [answer, setAnswer] = useState(() => (daily ? wg.pick(games.dailyRand(today(), 'word')) : wg.pick(Math.random)))
  const [guesses, setGuesses] = useState<string[]>(() => (daily ? (loadDay<string[]>('word') ?? []) : []))
  const [cur, setCur] = useState('')
  const [copied, setCopied] = useState(false)

  const won = guesses.includes(answer)
  const lost = !won && guesses.length >= wg.TRIES
  const over = won || lost
  const keys = wg.keyMarks(guesses, answer)

  useEffect(() => {
    if (isDaily) saveDay('word', guesses)
    if (isDaily && won) markDaily('word')
    if (won) offerScore('word', guesses.length, true)
  }, [guesses, isDaily, won])

  const type = useCallback(
    (k: string) => {
      if (over) return
      if (k === 'Enter') {
        if (cur.length === wg.LEN) {
          setGuesses((g) => [...g, cur])
          setCur('')
        }
      } else if (k === 'Backspace') setCur((c) => c.slice(0, -1))
      else if (/^[a-z]$/.test(k)) setCur((c) => (c.length < wg.LEN ? c + k : c))
    },
    [cur, over],
  )
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (k === 'Enter' || k === 'Backspace' || /^[a-z]$/.test(k)) {
        e.preventDefault()
        type(k)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [type])

  const fresh = () => {
    setIsDaily(false)
    setAnswer(wg.pick(Math.random))
    setGuesses([])
    setCur('')
  }
  const share = async () => {
    const grid = guesses
      .map((g) =>
        wg
          .mark(g, answer)
          .map((m) => EMOJI[m])
          .join(''),
      )
      .join('\n')
    try {
      await navigator.clipboard.writeText(`Stilltab word ${won ? guesses.length : 'X'}/${wg.TRIES}\n${grid}`)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard blocked */
    }
  }
  const best = bestScore('word')

  return (
    <div className="grid justify-items-center gap-4">
      <GameBar
        stats={[
          ['Try', `${Math.min(guesses.length + (over ? 0 : 1), wg.TRIES)}/${wg.TRIES}`],
          ['Best', best ?? '–'],
        ]}
        onNew={fresh}
        newLabel={isDaily ? 'Free play' : 'New word'}
      >
        {isDaily && (
          <span className="rounded-full bg-surface-sunken px-3 py-1.5 text-sm text-fg-muted">
            {dailyDone('word') ? 'Daily ✓' : 'Daily word'}
          </span>
        )}
      </GameBar>
      <div className="grid gap-1.5" aria-label="Guesses">
        {Array.from({ length: wg.TRIES }, (_, r) => {
          const g = guesses[r]
          const marks = g ? wg.mark(g, answer) : null
          const text = g ?? (r === guesses.length ? cur : '')
          return (
            <div key={r} className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: wg.LEN }, (_, c) => (
                <div
                  key={c}
                  className={cn(
                    'grid size-12 place-items-center rounded-[10px] text-xl font-semibold uppercase transition-colors duration-300 sm:size-14',
                    marks ? TILE[marks[c]] : TILE.blank,
                    !marks && text[c] && 'ring-1 ring-fg/30',
                  )}
                  style={marks ? { transitionDelay: `${c * 90}ms` } : undefined}
                >
                  {text[c] ?? ''}
                </div>
              ))}
            </div>
          )
        })}
      </div>
      <p className="mb-2 h-7 font-display text-xl text-fg">
        {won ? 'Lovely. Solved.' : lost ? `It was “${answer}”` : 'Any five letters, six tries'}
      </p>
      {over && (
        <button
          type="button"
          onClick={share}
          className="flex items-center gap-2 rounded-full bg-surface-sunken px-4 py-2 text-sm text-fg-muted hover:bg-surface-hover hover:text-fg"
        >
          <Copy size={14} aria-hidden /> {copied ? 'Copied' : 'Copy result'}
        </button>
      )}
      <div className="grid gap-1.5">
        {ROWS_KB.map((row, i) => (
          <div key={row} className="flex justify-center gap-1">
            {i === 2 && (
              <button
                type="button"
                onClick={() => type('Enter')}
                className="h-11 rounded-[8px] bg-surface-sunken px-2.5 text-xs text-fg hover:bg-surface-hover"
              >
                Enter
              </button>
            )}
            {[...row].map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => type(l)}
                className={cn(
                  'h-11 w-8 rounded-[8px] text-sm uppercase transition-colors sm:w-9',
                  keys[l] ? TILE[keys[l]] : 'bg-surface-sunken text-fg hover:bg-surface-hover',
                )}
              >
                {l}
              </button>
            ))}
            {i === 2 && (
              <button
                type="button"
                aria-label="Delete"
                onClick={() => type('Backspace')}
                className="grid h-11 w-11 place-items-center rounded-[8px] bg-surface-sunken text-fg hover:bg-surface-hover"
              >
                <Delete size={16} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
