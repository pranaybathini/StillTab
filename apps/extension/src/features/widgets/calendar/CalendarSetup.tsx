import { useState } from 'react'
import { LoaderCircle, Lock } from 'lucide-react'
import { Button, cn, inputClass } from '@stilltab/ui'
import { parseSupportedFeedUrl, upcomingEvents, type Occurrence } from '@stilltab/core'
import { hasOrigin, requestOrigin, revokeOrigin } from '@/shared/platform/network'
import { eventsFrom, feedCache, loadFeed } from './feed'
import { GUIDE_TABS } from './setupGuide'

const whenFmt = new Intl.DateTimeFormat([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })
const dateFmt = new Intl.DateTimeFormat([], { weekday: 'short', month: 'short', day: 'numeric' })

type Step =
  | { name: 'edit' }
  | { name: 'checking' }
  | { name: 'preview'; url: string; origin: string; hadAccess: boolean; sample: Occurrence[]; label: string }

/**
 * Guided calendar connection. Pick where the calendar lives, follow the steps, paste the link. "Check" asks the
 * browser for that one host, fetches the feed and shows the next events; nothing is saved until the user
 * confirms. The address is never logged or echoed in a message.
 */
export function CalendarSetup({ onConnect }: { onConnect: (url: string) => Promise<void> }) {
  const [tabId, setTabId] = useState(GUIDE_TABS[0].id)
  const [text, setText] = useState('')
  const [step, setStep] = useState<Step>({ name: 'edit' })
  const [error, setError] = useState<string>()
  const [denied, setDenied] = useState(false)
  const tab = GUIDE_TABS.find((t) => t.id === tabId) ?? GUIDE_TABS[0]
  const parsed = text.trim() ? parseSupportedFeedUrl(text) : undefined
  const host = parsed?.ok ? parsed.origin.replace(/^https:\/\//, '').replace(/\/\*$/, '') : undefined

  const check = async () => {
    const p = parseSupportedFeedUrl(text)
    if (!p.ok) return setError(p.message)
    setError(undefined)
    setDenied(false)
    setStep({ name: 'checking' })
    // The browser's prompt needs this to run straight from the click, so permission is asked before any await of ours.
    const had = hasOrigin(p.origin)
    const granted = await requestOrigin(p.origin)
    const hadAccess = await had
    if (!granted) {
      setDenied(true)
      setStep({ name: 'edit' })
      return setError(`Access to ${host ?? p.host} wasn’t allowed, so nothing was connected. Choose Try again when you’re ready.`)
    }
    try {
      const feed = await loadFeed(p.url)
      await feedCache.set(p.url, feed)
      const sample = upcomingEvents(eventsFrom(feed), Date.now(), 14, 3)
      setStep({ name: 'preview', url: p.url, origin: p.origin, hadAccess, sample, label: p.label })
    } catch (e) {
      if (!hadAccess) await revokeOrigin(p.origin)
      setError(e instanceof Error ? e.message : 'Couldn’t read that calendar.')
      setStep({ name: 'edit' })
    }
  }

  const back = async (s: Extract<Step, { name: 'preview' }>) => {
    if (!s.hadAccess) await revokeOrigin(s.origin)
    await feedCache.clear(s.url)
    setStep({ name: 'edit' })
  }

  if (step.name === 'preview') {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <p className="text-sm text-fg">
          Found your {step.label} calendar.{' '}
          {step.sample.length ? 'Here’s what’s coming up:' : 'It has nothing in the next two weeks, but it’s readable.'}
        </p>
        {step.sample.length > 0 && (
          <ul className="grid divide-y divide-line/60 rounded-field bg-surface-sunken px-3" aria-label="Next events">
            {step.sample.map((o, i) => (
              <li key={`${o.uid}-${o.start}-${i}`} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 py-1.5 text-sm">
                <span className="text-fg-muted tabular-nums">{o.allDay ? dateFmt.format(o.start) : whenFmt.format(o.start)}</span>
                <span className="truncate text-fg" title={o.summary}>
                  {o.summary}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <Button
            variant="primary"
            onClick={async () => {
              try {
                await onConnect(step.url)
              } catch (e) {
                setError(e instanceof Error ? e.message : 'Couldn’t save on this device.')
              }
            }}
          >
            Looks right, connect
          </Button>
          <Button variant="ghost" onClick={() => void back(step)}>
            Change address
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    )
  }

  const busy = step.name === 'checking'
  return (
    <form
      className="grid grid-cols-[minmax(0,1fr)] gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        void check()
      }}
    >
      <p className="text-sm text-fg-muted">See today’s and the coming week’s events. Pick where your calendar lives.</p>
      <div role="tablist" aria-label="Calendar service" className="flex gap-1 rounded-field bg-surface-sunken p-1">
        {GUIDE_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`cal-tab-${t.id}`}
            aria-selected={t.id === tabId}
            aria-controls="cal-guide"
            onClick={() => setTabId(t.id)}
            className={cn(
              'min-h-8 flex-1 rounded-field px-2 text-sm transition-colors',
              t.id === tabId ? 'bg-surface text-fg shadow-sm' : 'text-fg-muted hover:text-fg',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div id="cal-guide" role="tabpanel" aria-labelledby={`cal-tab-${tab.id}`} className="grid gap-2">
        <ol className="grid list-decimal gap-1 pl-5 text-sm text-fg-muted marker:text-fg-subtle">
          {tab.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        {tab.note && <p className="break-words text-xs text-fg-subtle">{tab.note}</p>}
      </div>
      <label className="grid gap-1.5">
        <span className="text-sm text-fg">Calendar address (iCal)</span>
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setError(undefined)
          }}
          autoComplete="off"
          spellCheck={false}
          placeholder={tab.placeholder}
          className={inputClass}
          aria-invalid={parsed && !parsed.ok ? true : undefined}
          aria-describedby="cal-hint"
        />
      </label>
      <p
        id="cal-hint"
        role={parsed && !parsed.ok ? 'alert' : undefined}
        className={cn('text-xs', parsed && !parsed.ok ? 'text-danger' : 'text-fg-subtle')}
      >
        {parsed && !parsed.ok
          ? parsed.message
          : host
            ? `Looks like a ${parsed?.ok ? parsed.label : ''} address.`
            : 'The address is a secret: anyone who has it can read this calendar.'}
      </p>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {host && (
        <p className="text-xs text-fg-muted">
          Next, your browser will ask to let Stilltab access <span className="font-medium text-fg">{host}</span> so it can download this one
          calendar file. Nothing else on that site.
        </p>
      )}
      <Button
        type="submit"
        variant="primary"
        disabled={busy || !parsed?.ok}
        icon={busy ? <LoaderCircle size={15} className="animate-spin" /> : undefined}
      >
        {busy ? 'Checking…' : denied ? 'Try again' : 'Check calendar'}
      </Button>
      <p className="flex items-start gap-1.5 text-xs text-fg-subtle">
        <Lock size={12} className="mt-0.5 shrink-0" aria-hidden />
        <span>
          The address stays on this device and is left out of backups. Your browser downloads the calendar straight from the host above: no
          Stilltab server is involved.
        </span>
      </p>
    </form>
  )
}
