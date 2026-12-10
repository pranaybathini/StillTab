import { useEffect, useRef, useState } from 'react'
import { arcade, games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { padTone } from '../platform/sound'
import { Hud } from './shared/Hud'
import { useRng } from './shared/useRng'

const { recall } = games
const COLORS = ['#e0685a', '#6fc1d6', '#e6cf6b', '#8fc98a', '#d98fa8', '#e8a65a']

export default function EchoGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const par = arcade.gameMeta('simon')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const pads = recall.ECHO[difficulty].pads
  const [seq, setSeq] = useState<number[]>(() => recall.echoNext([], difficulty, rng))
  const [phase, setPhase] = useState<'show' | 'input' | 'over'>('show')
  const [lit, setLit] = useState<number | null>(null)
  const [at, setAt] = useState(0)
  const [wrong, setWrong] = useState(false)
  const ended = useRef(false)
  const done = seq.length - 1

  // Play the sequence back, one pad at a time. Stops when paused and resumes from the start of the sequence.
  useEffect(() => {
    if (phase !== 'show' || paused) return
    const step = recall.echoStep(difficulty, seq.length)
    const timers: number[] = []
    seq.forEach((p, i) => {
      timers.push(
        window.setTimeout(
          () => {
            setLit(p)
            padTone(p)
          },
          600 + i * step,
        ),
      )
      timers.push(window.setTimeout(() => setLit(null), 600 + i * step + step * 0.6))
    })
    timers.push(window.setTimeout(() => (setPhase('input'), setAt(0)), 600 + seq.length * step))
    return () => timers.forEach(window.clearTimeout)
  }, [phase, seq, paused, difficulty])

  const press = (p: number) => {
    if (phase !== 'input' || paused) return
    setLit(p)
    padTone(p)
    window.setTimeout(() => setLit(null), 150)
    if (p !== seq[at]) {
      setWrong(true)
      setPhase('over')
      if (!ended.current) {
        ended.current = true
        window.setTimeout(() => onFinish({ outcome: done >= par ? 'win' : 'loss', score: done }), 900)
      }
    } else if (at + 1 === seq.length) {
      setPhase('show')
      setSeq(recall.echoNext(seq, difficulty, rng))
    } else setAt(at + 1)
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const k = Number(e.key) - 1
      if (k >= 0 && k < pads) press(k)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  return (
    <div className="grid justify-items-center gap-4">
      <Hud
        stats={[
          ['Repeated', done],
          ['Goal', par],
        ]}
      />
      <div className={cn('grid w-full max-w-[22rem] gap-3', pads === 6 ? 'grid-cols-3' : 'grid-cols-2')}>
        {Array.from({ length: pads }, (_, p) => (
          <button
            key={p}
            type="button"
            aria-label={`Pad ${p + 1}`}
            onClick={() => press(p)}
            style={{ background: COLORS[p], opacity: lit === p ? 1 : 0.42 }}
            className="aspect-square rounded-[18px] outline-none transition-opacity duration-100 focus-visible:ring-4 focus-visible:ring-accent"
          />
        ))}
      </div>
      <p className="h-7 font-display text-xl text-fg" aria-live="polite">
        {wrong ? 'Not that one.' : phase === 'show' ? 'Watch…' : 'Your turn'}
      </p>
      <p className="text-sm text-fg-subtle">Click the pads, or press {pads === 6 ? '1 to 6' : '1 to 4'}.</p>
    </div>
  )
}
