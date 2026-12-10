import { useRef, useState } from 'react'
import { arcade, games } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import type { GameProps } from '../platform/types'
import { sfx } from '../platform/sound'
import { Hud } from './shared/Hud'
import { CanvasStage } from './shared/CanvasStage'
import { AimControls } from './shared/AimControls'
import { useAim, worldPoint } from './shared/useAim'
import { useCanvasLoop } from './shared/useCanvasLoop'
import { useRng } from './shared/useRng'

const { bowling } = games
const ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
/** How a roll reads on the card: X for a strike, / for a spare, - for a miss. `k` is the roll's place in its frame. */
const mark = (rolls: number[], i: number, k: number) => {
  const r = rolls[i]
  if (r === 10) return 'X'
  if (k >= 1 && rolls[i - 1] !== 10 && rolls[i - 1] + r === 10 && (k === 1 || rolls[i - 2] === 10)) return '/'
  return r === 0 ? '-' : String(r)
}

export default function BowlingGame({ difficulty, seed, paused, onFinish }: GameProps) {
  const rng = useRng(seed)
  const par = arcade.gameMeta('bowling')!.par![['easy', 'medium', 'hard'].indexOf(difficulty)]
  const cfg = bowling.CONFIG[difficulty]
  const roll = useRef(bowling.newRoll(difficulty))
  const rolling = useRef(false)
  const startIds = useRef<number[]>(ALL)
  const leftIds = useRef<number[]>(ALL)
  const ballX = useRef(bowling.W / 2)
  const ended = useRef(false)
  const [rolls, setRolls] = useState<number[]>([])
  const [x, setX] = useState(bowling.W / 2)
  const [msg, setMsg] = useState('')

  const finishRoll = () => {
    const r = roll.current
    const down = bowling.knocked(r)
    const count = down.length
    leftIds.current = startIds.current.filter((id) => !down.includes(id))
    const all = [...rolls, count]
    setRolls(all)
    rolling.current = false
    const pos = bowling.position(all)
    setMsg(
      count === 10 && startIds.current.length === 10
        ? 'Strike!'
        : leftIds.current.length === 0
          ? 'Spare!'
          : count === 0
            ? 'Gutter or miss.'
            : `${count} down`,
    )
    if (pos.done) {
      if (!ended.current) {
        ended.current = true
        const total = bowling.scoreFrames(all).total
        window.setTimeout(() => onFinish({ outcome: total >= par ? 'win' : 'loss', score: total, perfect: total === 300 }), 1000)
      }
      return
    }
    startIds.current = pos.standing === 'all' ? ALL : leftIds.current
    window.setTimeout(() => {
      roll.current = bowling.newRoll(difficulty, startIds.current)
      aim.current.angle = -Math.PI / 2
    }, 900)
  }

  const shoot = (angle: number, power: number) => {
    if (rolling.current || ended.current) return
    rolling.current = true
    sfx('hit')
    // The shot is a slingshot: `angle` points where the ball goes. Convert to "off straight ahead", limited so it stays on the lane.
    const off = Math.max(-0.45, Math.min(0.45, angle + Math.PI / 2))
    roll.current = bowling.launch(roll.current, ballX.current, off, power, difficulty, rng)
    setMsg('')
  }

  const { aim, tick, handlers } = useAim({
    enabled: true,
    paused,
    startAngle: -Math.PI / 2,
    maxPull: 100,
    fromWorld: (e) => worldPoint(e, bowling.W, bowling.H),
    onShoot: shoot,
  })

  const update = (dt: number) => {
    if (!rolling.current) tick(dt)
    else {
      roll.current = bowling.step(roll.current, dt)
      if (roll.current.over) finishRoll()
    }
  }

  const canvas = useCanvasLoop({
    width: bowling.W,
    height: bowling.H,
    paused,
    update,
    draw: (ctx, pal) => {
      const r = roll.current
      ctx.clearRect(0, 0, bowling.W, bowling.H)
      ctx.fillStyle = '#1a1c1a'
      ctx.fillRect(0, 0, bowling.W, bowling.H)
      ctx.fillStyle = '#c9a56a'
      ctx.fillRect(bowling.LANE.x0, 0, bowling.LANE.x1 - bowling.LANE.x0, bowling.H)
      ctx.fillStyle = 'rgba(0,0,0,0.12)'
      for (let i = 1; i < 6; i++) ctx.fillRect(bowling.LANE.x0 + ((bowling.LANE.x1 - bowling.LANE.x0) / 6) * i - 0.5, 0, 1, bowling.H)
      ctx.fillStyle = '#2a2d2a'
      ctx.fillRect(bowling.LANE.x0 - 16, 0, 16, bowling.H)
      ctx.fillRect(bowling.LANE.x1, 0, 16, bowling.H)
      for (const p of r.pins) {
        ctx.globalAlpha = p.down ? 0.35 : 1
        ctx.fillStyle = '#f6efe0'
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = pal.danger
        ctx.fillRect(p.x - p.r * 0.6, p.y - 1, p.r * 1.2, 2)
        ctx.globalAlpha = 1
      }
      const b = r.ball
      const bx = rolling.current ? b.x : ballX.current
      ctx.fillStyle = '#2d4a8a'
      ctx.beginPath()
      ctx.arc(bx, b.y, b.r, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#9db6ec'
      ctx.beginPath()
      ctx.arc(bx - 3, b.y - 3, 2.2, 0, Math.PI * 2)
      ctx.fill()
      if (!rolling.current && !ended.current) {
        const a = aim.current
        const off = Math.max(-0.45, Math.min(0.45, a.angle + Math.PI / 2))
        const len = 60 + a.power * 220
        ctx.strokeStyle = pal.fg
        ctx.globalAlpha = 0.8
        ctx.setLineDash([5, 6])
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(bx, b.y)
        ctx.lineTo(bx + Math.sin(off) * len, b.y - Math.cos(off) * len)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.globalAlpha = 1
        if (cfg.hook) {
          ctx.fillStyle = pal.warn
          ctx.font = '600 10px system-ui, sans-serif'
          ctx.fillText('The ball hooks', 8, bowling.H - 8)
        }
      }
    },
  })

  const { frames, total } = bowling.scoreFrames(rolls)
  const pos = bowling.position(rolls)

  return (
    <CanvasStage
      canvasRef={canvas}
      width={bowling.W}
      height={bowling.H}
      label="Bowling lane. Drag away from where you want the ball to go, then release."
      started
      startText=""
      onStart={() => undefined}
      className="w-full max-w-[18rem]"
      {...handlers}
    >
      <Hud
        stats={[
          ['Frame', Math.min(10, pos.frame + 1)],
          ['Score', total],
          ['Goal', par],
        ]}
      />
      <label className="flex w-full max-w-[18rem] items-center gap-3 text-sm text-fg-muted">
        Ball position
        <input
          type="range"
          min={bowling.LANE.x0 + bowling.BALL_R}
          max={bowling.LANE.x1 - bowling.BALL_R}
          value={x}
          disabled={rolling.current}
          onChange={(e) => {
            ballX.current = Number(e.target.value)
            setX(ballX.current)
          }}
          className="flex-1 accent-[var(--st-accent)]"
        />
      </label>
      <AimControls aim={aim} onShoot={shoot} ready={() => !rolling.current && !ended.current} />
      <div
        className="grid w-full max-w-[30rem] grid-cols-10 gap-px overflow-hidden rounded-field bg-line text-center text-xs"
        aria-label="Scorecard"
      >
        {Array.from({ length: 10 }, (_, f) => {
          const fr = frames[f]
          const fi = (() => {
            let i = 0
            for (let k = 0; k < f; k++) i += rolls[i] === 10 ? 1 : 2
            return i
          })()
          return (
            <div key={f} className={cn('bg-surface-sunken py-1', pos.frame === f && !pos.done && 'bg-surface-hover')}>
              <div className="text-fg-subtle">{f + 1}</div>
              <div className="h-4 whitespace-nowrap tabular-nums text-fg">
                {fr ? fr.rolls.map((_, k) => mark(rolls, fi + k, k)).join(' ') : ''}
              </div>
              <div className="h-4 font-semibold tabular-nums text-fg">{fr?.total ?? ''}</div>
            </div>
          )
        })}
      </div>
      <p className="min-h-6 text-sm text-fg-muted" aria-live="polite">
        {msg}
      </p>
      <p className="text-sm text-fg-subtle">
        Slide the ball along the foul line, aim with the joystick, set the power, then Shoot. You can also drag on the lane, or use arrows
        and Space.
      </p>
    </CanvasStage>
  )
}
