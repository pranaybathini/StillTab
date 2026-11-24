import { useState } from 'react'
import { ExternalLink, Globe } from 'lucide-react'
import { normaliseUrl, readWidgetData, writeWidgetData } from '@stilltab/core'
import { Button, inputClass } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'

/** Shows one web page inside the widget. Some sites refuse to be shown this way; the link beneath opens them in a tab. */
export function EmbedWidget() {
  const stored = useWorkspace((s) => readWidgetData(s.widgetData, 'embed', 'url'))
  const set = useWorkspace((s) => s.set)
  const url = typeof stored === 'string' && /^https:\/\//i.test(stored) ? stored : ''
  const [text, setText] = useState(url)
  const [error, setError] = useState<string>()

  const save = (value: string) => set('widgetData', writeWidgetData(useWorkspace.getState().widgetData, 'embed', 'url', value))
  const submit = () => {
    if (!text.trim()) return save('')
    const href = normaliseUrl(text)
    if (!href || !/^https:\/\//i.test(href)) return setError('Enter a secure (https) web address, like wikipedia.org')
    setError(undefined)
    save(href)
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <form
        className="flex gap-2"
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
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setError(undefined)
          }}
        />
        <Button type="submit" variant="secondary" size="sm" icon={<Globe size={14} />}>
          Show
        </Button>
      </form>
      {error && <p className="text-sm text-danger">{error}</p>}
      {url && (
        <>
          <iframe
            title="Embedded page"
            src={url}
            loading="lazy"
            referrerPolicy="no-referrer"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            className="h-72 w-full rounded-field border border-line bg-white"
          />
          <a href={url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 text-sm text-fg-subtle hover:text-fg">
            <ExternalLink size={13} aria-hidden /> Blank? This site may not allow embedding. Open it in a tab
          </a>
        </>
      )}
    </div>
  )
}
