import { cn, useNow } from '@stilltab/ui'
import { formatDuration } from '@stilltab/core'
import { useWorkspace } from '@/state/store'
import { AnalogClock } from './AnalogClock'
import { Quote } from './Quote'

const greetingFor = (h: number) => {
  if (h < 5) return 'Good night'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  if (h < 22) return 'Good evening'
  return 'Good night'
}

/** `bare`: Quiet layout at rest — only the time, with date, greeting and quote faded out. */
export function Clock({ align = 'center', bare = false }: { align?: 'center' | 'start'; bare?: boolean }) {
  const now = useNow(1000)
  const hour12 = useWorkspace((s) => s.hour12)
  const name = useWorkspace((s) => s.name.trim())
  const showGreeting = useWorkspace((s) => s.showGreeting)
  const showDate = useWorkspace((s) => s.showDate)
  const showClock = useWorkspace((s) => s.showClock)
  const clockFace = useWorkspace((s) => s.clockFace)
  const quoteMode = useWorkspace((s) => s.quoteMode)
  const showQuote = useWorkspace((s) => s.showQuote)
  const showAuthor = useWorkspace((s) => s.showAuthor)
  const focus = useWorkspace((s) => s.focus)
  const tasks = useWorkspace((s) => s.tasks)

  const h = now.getHours()
  const hh = hour12 ? String(h % 12 || 12) : String(h).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const date = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })

  let context: string | null = null
  if (focus.status !== 'idle') {
    const left = focus.status === 'running' && focus.endsAt ? focus.endsAt - now.getTime() : (focus.remainingMs ?? 0)
    const task = tasks.find((t) => t.id === focus.taskId)
    const what = focus.mode === 'focus' ? (task ? task.title : 'Focus session') : 'Break'
    context = `${what}, ${formatDuration(left)} ${focus.status === 'paused' ? 'paused' : 'left'}`
  }

  const fade = cn('transition-opacity duration-700 ease-calm', bare && 'opacity-0')
  return (
    <div className={cn('st-canvas-text grid', align === 'center' ? 'justify-items-center text-center' : 'justify-items-start text-left')}>
      {showDate && <p className={cn('text-sm font-medium text-canvas-muted', fade)}>{date}</p>}
      {showClock && clockFace === 'analog' && (
        <div className={cn(showDate && 'mt-3')}>
          <AnalogClock now={now} />
        </div>
      )}
      {showClock && clockFace !== 'analog' && (
        <time
          dateTime={now.toISOString()}
          className={cn('st-clock flex items-baseline', showDate && 'mt-2')}
          aria-label={now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12 })}
        >
          <span>{hh}</span>
          <span className="mx-[0.04em] -translate-y-[0.06em]">:</span>
          <span>{mm}</span>
          {hour12 && (
            <span className="ml-[0.18em] font-ui text-lg font-medium tracking-normal text-canvas-muted">{h < 12 ? 'am' : 'pm'}</span>
          )}
        </time>
      )}
      {showGreeting && (
        <p
          className={cn('font-display text-lg text-canvas', (showClock || showDate) && 'mt-4', fade)}
          style={{ fontVariationSettings: "'opsz' 24, 'SOFT' 50" }}
        >
          {greetingFor(h)}
          {name ? `, ${name}` : ''}
        </p>
      )}
      {showQuote && quoteMode !== 'off' && (
        <Quote
          mode={quoteMode}
          author={showAuthor}
          align={align}
          className={cn('max-w-[34rem]', showGreeting ? 'mt-3' : showClock || showDate ? 'mt-4' : '', fade)}
        />
      )}
      {context && (
        <p
          className="mt-3 inline-flex items-center gap-2 rounded-full bg-canvas-chip px-3 py-1 text-sm text-canvas backdrop-blur-md"
          role="status"
        >
          <span className={cn('size-1.5 rounded-full bg-accent', focus.status === 'running' && 'animate-pulse')} />
          {context}
        </p>
      )}
    </div>
  )
}
