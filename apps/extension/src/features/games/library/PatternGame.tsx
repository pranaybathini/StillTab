import { useEffect, useMemo, useRef, useState } from 'react'
import { Heart } from 'lucide-react'
import { arcade, games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { sfx } from '../platform/sound'
import { Hud } from './shared/Hud'
import { useRng } from './shared/useRng'

const { recall } = games

export default function PatternGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const par = arcade.gameMeta('pattern')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const [round, setRound] = useState(1)
  const [lives, setLives] = useState<number>(recall.PATTERN[difficulty].lives)
  const [tries, setTries] = useState(0)
  const board = useMemo(() => recall.patternMake(difficulty, round, rng), [round, tries]) // eslint-disable-line react-hooks/exhaustive-deps
  const [phase, setPhase] = useState<'show' | 'input' | 'over'>('show')
  const [picked, setPicked] = useState<number[]>([])
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null)
  const ended = useRef(false)

  useEffect(() => {
    if (phase !== 'show' || paused) return
    const t = window.setTimeout(() => setPhase('input'), 900 + board.lit.length * 220)
    return () => window.clearTimeout(t)
  }, [phase, paused, board])

  const next = (ok: boolean) => {
    const left = ok ? lives : lives - 1
    setFlash(ok ? 'ok' : 'bad')
    sfx(ok ? 'good' : 'bad')
    window.setTimeout(() => {
      setFlash(null)
      if (left <= 0) {
        setPhase('over')
        if (!ended.current) {
          ended.current = true
          const score = round - 1
          onFinish({ outcome: score >= par ? 'win' : 'loss', score })
        }
        return
      }
      setLives(left)
      setPicked([])
      if (ok) setRound((r) => r + 1)
      else setTries((t) => t + 1)
      setPhase('show')
    }, 800)
  }

  const pick = (i: number) => {
    if (phase !== 'input' || paused || picked.includes(i)) return
    if (!board.lit.includes(i)) {
      setPicked([...picked, i])
      setPhase('over')
      return next(false)
    }
    const now = [...picked, i]
    setPicked(now)
    if (now.length === board.lit.length) {
      setPhase('over')
      next(true)
    }
  }

  const showing = phase === 'show'
  return (
    <div className="grid justify-items-center gap-4">
      <Hud
        stats={[
          ['Round', round],
          ['Goal', par],
        ]}
      >
        <span className="flex items-center gap-1 rounded-full bg-surface-sunken px-3 py-1.5 text-fg-muted" aria-label={`${lives} lives`}>
          {Array.from({ length: lives }, (_, i) => (
            <Heart key={i} size={16} className="fill-danger text-danger" aria-hidden />
          ))}
        </span>
      </Hud>
      <div className="grid w-full max-w-[24rem] gap-2" style={{ gridTemplateColumns: `repeat(${board.n}, 1fr)` }}>
        {Array.from({ length: board.n * board.n }, (_, i) => {
          const on = showing ? board.lit.includes(i) : picked.includes(i) && board.lit.includes(i)
          const miss = picked.includes(i) && !board.lit.includes(i)
          const reveal = flash === 'bad' && board.lit.includes(i) && !picked.includes(i)
          return (
            <button
              key={i}
              type="button"
              aria-label={`Square ${i + 1}${on ? ', lit' : ''}`}
              onClick={() => pick(i)}
              className={cn(
                'aspect-square rounded-[10px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent',
                on ? 'bg-accent' : miss ? 'bg-danger' : reveal ? 'bg-accent/40' : 'bg-surface-sunken hover:bg-surface-hover',
              )}
            />
          )
        })}
      </div>
      <p className="h-7 font-display text-xl text-fg" aria-live="polite">
        {flash === 'ok' ? 'Nice!' : flash === 'bad' ? 'Missed one.' : showing ? 'Remember these…' : 'Tap the squares that lit up'}
      </p>
    </div>
  )
}
