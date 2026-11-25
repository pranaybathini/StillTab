import { useState } from 'react'
import { ExternalLink, Pencil, Smartphone } from 'lucide-react'
import { normaliseUrl, readWidgetData, writeWidgetData } from '@stilltab/core'
import { Button, cn, inputClass, Switch } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { useWidgetId } from '@/features/widgets/runtime/widgetId'

/** Phone width for "Mobile view": the page lays itself out as it would on a phone. */
const MOBILE_W = 390

export const httpsUrl = (text: string): string | null => {
  const href = normaliseUrl(text)
  return href && /^https:\/\//i.test(href) ? href : null
}

/** The page itself, filling whatever space it is given. Shared with the builder's live preview. */
export function EmbedFrame({ url, mobile, className }: { url: string; mobile?: boolean; className?: string }) {
  return (
    <div className={cn('flex min-h-0 justify-center overflow-hidden rounded-field border border-line bg-white', className)}>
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

/** Shows one web page inside the widget, at whatever size the widget is given. Each copy keeps its own page. */
export function EmbedWidget() {
  const wid = useWidgetId('embed')
  const stored = useWorkspace((s) => readWidgetData(s.widgetData, wid, 'url'))
  const mobile = useWorkspace((s) => readWidgetData(s.widgetData, wid, 'mobile') === true)
  const set = useWorkspace((s) => s.set)
  const url = typeof stored === 'string' && /^https:\/\//i.test(stored) ? stored : ''
  const [editing, setEditing] = useState(!url)
  const [text, setText] = useState(url)
  const [error, setError] = useState<string>()

  const write = (field: string, value: unknown) => set('widgetData', writeWidgetData(useWorkspace.getState().widgetData, wid, field, value))
  const submit = () => {
    const href = httpsUrl(text)
    if (!href) return setError('Enter a secure (https) web address, like wikipedia.org')
    setError(undefined)
    write('url', href)
    setEditing(false)
  }

  if (editing || !url) {
    return (
      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <input
          aria-label="Web page address"
          className={inputClass}
          placeholder="wikipedia.org"
          inputMode="url"
          autoFocus
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setError(undefined)
          }}
        />
        {error && <p className="text-sm text-danger">{error}</p>}
        <Switch label="Mobile view" description="Show the page as it looks on a phone" checked={mobile} onChange={(v) => write('mobile', v)} />
        <div className="flex gap-2">
          <Button type="submit" variant="primary" size="sm">
            Show page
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
    <div className="flex h-full min-h-72 flex-col gap-2">
      <EmbedFrame url={url} mobile={mobile} className="min-h-60 flex-1" />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-subtle">
        <a href={url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 hover:text-fg">
          <ExternalLink size={12} aria-hidden /> Open in tab
        </a>
        <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1 hover:text-fg">
          <Pencil size={12} aria-hidden /> Change
        </button>
        <button type="button" onClick={() => write('mobile', !mobile)} className={cn('inline-flex items-center gap-1 hover:text-fg', mobile && 'text-fg')}>
          <Smartphone size={12} aria-hidden /> Mobile
        </button>
        <span className="basis-full text-fg-subtle">Blank? Some sites refuse to be shown inside another page.</span>
      </div>
    </div>
  )
}
