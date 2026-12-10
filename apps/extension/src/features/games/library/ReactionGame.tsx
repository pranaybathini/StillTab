import { useEffect, useRef, useState } from 'react'
import { games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { sfx } from '../platform/sound'
import { Hud } from './shared/Hud'
import { useRng } from './shared/useRng'

const { recall } = games

export default function ReactionGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const cfg = recall.REACTION[difficulty]
  const [times, setTimes] = useState<number[]>([])
  const [bad, setBad] = useState(0)
  const [state, setState] = useState<'ready' | 'wait' | 'go' | 'early' | 'shown'>('ready')
  const [last, setLast] = useState(0)
  const goAt = useRef(0)
  const ended = useRef(false)

  useEffect(() => {
    if (state !== 'wait' || paused) return
    const t = window.setTimeout(
      () => {
        goAt.current = performance.now()
        setState('go')
        sfx('go')
      },
      recall.reactionDelay(difficulty, rng) * 1000,
    )
    return () => window.clearTimeout(t)
  }, [state, paused, difficulty]) // eslint-disable-line react-hooks/exhaustive-deps

  const act = () => {
    if (paused || ended.current) return
    if (state === 'ready' || state === 'early' || state === 'shown') {
      if (times.length >= cfg.rounds) return
      return setState('wait')
    }
    if (state === 'wait') {
      setBad((b) => b + 1)
      sfx('bad')
      return setState('early')
    }
    if (state === 'go') {
      const ms = Math.round(performance.now() - goAt.current)
      const all = [...times, ms]
      setLast(ms)
      setTimes(all)
      setState('shown')
      if (all.length >= cfg.rounds) {
        ended.current = true
        const score = recall.reactionScore(all, bad, difficulty)
        window.setTimeout(() => onFinish({ outcome: 'win', score }), 1100)
      }
    }
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), act())
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const text = {
    ready: 'Click, or press Space, to start',
    wait: 'Wait for green…',
    go: 'NOW!',
    early: 'Too soon. Click to try again.',
    shown: `${last} ms`,
  }[state]
  return (
    <div className="grid justify-items-center gap-4">
      <Hud
        stats={[
          ['Round', `${Math.min(times.length + (state === 'shown' ? 0 : 1), cfg.rounds)}/${cfg.rounds}`],
          ['False starts', bad],
        ]}
      />
      <button
        type="button"
        onClick={act}
        className={cn(
          'grid h-64 w-full max-w-[30rem] place-items-center rounded-[20px] font-display text-3xl text-white outline-none focus-visible:ring-4 focus-visible:ring-accent',
          state === 'go' ? 'bg-[#3fa65b]' : state === 'wait' ? 'bg-[#c0504a]' : 'bg-surface-sunken text-fg',
        )}
      >
        {text}
      </button>
      {times.length > 0 && <p className="text-sm text-fg-subtle tabular-nums">{times.join(' ms, ')} ms</p>}
      <p className="text-sm text-fg-subtle">
        {cfg.falseStartMs ? `Each false start adds ${cfg.falseStartMs} ms to your score.` : 'False starts are free on easy.'}
      </p>
    </div>
  )
}
