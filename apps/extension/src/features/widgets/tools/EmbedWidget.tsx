import { useState, type ReactNode, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { AppWindow, ExternalLink, Link2, Maximize2, Pencil, Smartphone } from 'lucide-react'
import { hostOfUrl, normaliseUrl, refusesFraming, writeWidgetData } from '@stilltab/core'
import { Button, cn, inputClass } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { useWidgetId } from '@/features/widgets/runtime/widgetId'
import { SiteIcon } from '@/features/home/Shortcuts'

/** Phone width for "Mobile view": the page lays itself out as it would on a phone. */
const MOBILE_W = 390

export type EmbedMode = 'page' | 'link'

export const httpsUrl = (text: string): string | null => {
  const href = normaliseUrl(text)
  return href && /^https:\/\//i.test(href) ? href : null
}

/** How a site starts out: a live page, or a shortcut tile for sites known to stay blank in a frame. */
export const defaultMode = (url: string): EmbedMode => (refusesFraming(url) ? 'link' : 'page')

/** The page itself, filling whatever space it is given. Shared with the builder's live preview. */
export function EmbedFrame({ url, mobile, className }: { url: string; mobile?: boolean; className?: string }) {
  return (
    <div
      className={cn(
        'flex min-h-0 justify-center overflow-hidden rounded-[14px] bg-white shadow-[inset_0_0_0_1px_var(--st-line)]',
        className,
      )}
    >
      <iframe
        key={url}
        title="Web page"
        src={url}
        loading="lazy"
        referrerPolicy="no-referrer"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        className="h-full min-h-0 border-0"
        style={{ width: mobile ? MOBILE_W : '100%', maxWidth: '100%' }}
      />
    </div>
  )
}

/** A site as a big tile: its icon, name and address. Opens the site. */
export function SiteTile({ url, title }: { url: string; title: string }) {
  return (
    <a
      href={url}
      className="group/site flex h-full min-h-24 items-center gap-4 rounded-[14px] bg-surface-sunken px-4 py-3 transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span className="grid size-12 shrink-0 place-items-center text-fg transition-transform group-hover/site:-translate-y-0.5">
        <SiteIcon url={url} title={title} size={32} />
      </span>
      <span className="grid min-w-0">
        <span className="truncate text-base font-medium text-fg">{title}</span>
        <span className="truncate text-sm text-fg-subtle">{hostOfUrl(url)}</span>
      </span>
    </a>
  )
}

/** The whole tile opens the site; dragging it (or the arrow keys) moves it. */
export function SiteIconTile({
  url,
  title,
  grip,
  onExpand,
}: {
  url: string
  title: string
  onExpand: () => void
  grip: { onPointerDown: (e: PointerEvent) => void; onKeyDown: (e: KeyboardEvent) => void }
}) {
  const from = useRef({ x: 0, y: 0 })
  return (
    <div className="group/icon relative h-full w-full">
      <a
        href={url}
        draggable={false}
        aria-label={`Open ${title}. Arrow keys move it.`}
        title={title}
        className="st-surface st-widget grid h-full w-full touch-none place-items-center select-none"
        onPointerDown={(e) => {
          from.current = { x: e.clientX, y: e.clientY }
          grip.onPointerDown(e)
        }}
        onKeyDown={grip.onKeyDown}
        onClick={(e) => {
          // A drag ends in a click too: only a press that stayed put opens the site.
          if (e.detail && Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) >= 4) e.preventDefault()
        }}
      >
        <SiteIcon url={url} title={title} size={28} />
      </a>
      <button
        type="button"
        aria-label={`Show ${title} as a page`}
        title="Show the page again"
        onClick={onExpand}
        className="absolute -top-2 -right-2 z-10 grid size-6 place-items-center rounded-full bg-surface-strong text-fg-muted opacity-0 shadow-soft group-hover/icon:opacity-100 hover:text-fg focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <Maximize2 size={11} aria-hidden />
      </button>
    </div>
  )
}

function Tool({
  label,
  onClick,
  href,
  on,
  children,
}: {
  label: string
  onClick?: () => void
  href?: string
  on?: boolean
  children: ReactNode
}) {
  const cls = cn(
    'grid size-7 place-items-center rounded-full text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-accent',
    on && 'bg-accent text-accent-fg hover:bg-accent hover:text-accent-fg',
  )
  return href ? (
    <a href={href} target="_blank" rel="noreferrer noopener" aria-label={label} title={label} className={cls}>
      {children}
    </a>
  ) : (
    <button type="button" aria-label={label} title={label} aria-pressed={on} onClick={onClick} className={cls}>
      {children}
    </button>
  )
}

/**
 * One website: shown live in the widget, or as a shortcut tile for sites that refuse to be framed (most big
 * sites do). Each copy keeps its own site, name and view.
 */
export function EmbedWidget() {
  const wid = useWidgetId('embed')
  const data = useWorkspace((s) => s.widgetData[wid])
  const set = useWorkspace((s) => s.set)
  const url = typeof data?.url === 'string' && /^https:\/\//i.test(data.url) ? data.url : ''
  const mobile = data?.mobile === true
  const mode: EmbedMode = data?.mode === 'link' || data?.mode === 'page' ? data.mode : defaultMode(url)
  const title = (typeof data?.title === 'string' && data.title.trim()) || hostOfUrl(url)
  const [editing, setEditing] = useState(!url)
  const [text, setText] = useState(url)
  const [error, setError] = useState<string>()

  const write = (field: string, value: unknown) => set('widgetData', writeWidgetData(useWorkspace.getState().widgetData, wid, field, value))
  const submit = () => {
    const href = httpsUrl(text)
    if (!href) return setError('Enter a secure (https) web address, like wikipedia.org')
    setError(undefined)
    if (href !== url) {
      write('url', href)
      write('mode', defaultMode(href))
    }
    setEditing(false)
  }

  if (editing || !url) {
    return (
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <input
          aria-label="Web address"
          className={inputClass}
          placeholder="wikipedia.org"
          inputMode="url"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setError(undefined)
          }}
        />
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" variant="primary" size="sm">
            Done
          </Button>
          {url && (
            <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    )
  }

  return (
    <div className="group/embed relative flex h-full flex-col">
      {mode === 'link' ? <SiteTile url={url} title={title} /> : <EmbedFrame url={url} mobile={mobile} className="min-h-60 flex-1" />}
      <div
        className={cn(
          'absolute flex items-center gap-0.5 rounded-full bg-surface-strong p-0.5 shadow-soft transition-opacity',
          'opacity-0 group-hover/embed:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100',
          mode === 'link' ? 'top-1/2 right-2 -translate-y-1/2' : 'right-2 bottom-2',
        )}
      >
        {mode === 'page' && (
          <>
            <Tool label="Open in a tab" href={url}>
              <ExternalLink size={13} />
            </Tool>
            <Tool label="Mobile view" on={mobile} onClick={() => write('mobile', !mobile)}>
              <Smartphone size={13} />
            </Tool>
          </>
        )}
        <Tool
          label={mode === 'page' ? 'Show as a shortcut (for sites that stay blank)' : 'Show the page here'}
          onClick={() => write('mode', mode === 'page' ? 'link' : 'page')}
        >
          {mode === 'page' ? <Link2 size={13} /> : <AppWindow size={13} />}
        </Tool>
        <Tool label="Change address" onClick={() => setEditing(true)}>
          <Pencil size={13} />
        </Tool>
      </div>
    </div>
  )
}
