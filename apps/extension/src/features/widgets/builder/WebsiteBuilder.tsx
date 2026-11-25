import { useEffect, useRef, useState } from 'react'
import { siteName as nameFrom } from '@stilltab/core'
import { Globe } from 'lucide-react'
import { Button, Switch, TextField } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { defaultMode, EmbedFrame, httpsUrl, SiteTile, type EmbedMode } from '@/features/widgets/tools/EmbedWidget'
import { Segmented } from '@stilltab/ui'
import { applyRule, askAccess, canUnblock, releaseSite } from '@/features/widgets/tools/embedAccess'

/** Makes a widget that shows one website, with a live preview. Each one is its own copy of the Web page widget. */
export function WebsiteBuilder({ onDone }: { onDone: () => void }) {
  const addCopy = useWorkspace((s) => s.addCopy)
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [mobile, setMobile] = useState(false)
  const url = httpsUrl(text)
  const [chosen, setChosen] = useState<EmbedMode | null>(null)
  const mode: EmbedMode = chosen ?? (url ? defaultMode(url) : 'page')

  // "Let this site load here": asked for in the click, kept only if the widget is actually added.
  const [allow, setAllow] = useState(false)
  const [denied, setDenied] = useState(false)
  const granted = useRef<string | null>(null)
  const kept = useRef(false)
  useEffect(
    () => () => {
      if (granted.current && !kept.current) void releaseSite(granted.current)
    },
    [],
  )
  // A different address needs its own say-so.
  useEffect(() => {
    if (granted.current && granted.current !== url) {
      void releaseSite(granted.current)
      granted.current = null
      setAllow(false)
    }
  }, [url])
  const toggleAllow = (on: boolean) => {
    setDenied(false)
    if (!on) {
      if (granted.current) void releaseSite(granted.current)
      granted.current = null
      return setAllow(false)
    }
    if (!url) return
    // No await before this: the browser only shows its question for a direct click.
    void askAccess(url).then((ok) => {
      granted.current = ok ? url : null
      setAllow(ok)
      setDenied(!ok)
      if (ok) setChosen('page')
    })
  }

  const add = async () => {
    if (!url) return
    const unblock = allow && granted.current === url && (await applyRule(url))
    kept.current = unblock
    addCopy('embed', { url, mobile, mode: unblock ? 'page' : mode, unblock, title: name.trim().slice(0, 40) || nameFrom(url) })
    onDone()
  }

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        void add()
      }}
    >
      <TextField
        label="Name"
        placeholder={url ? nameFrom(url) : 'My site'}
        value={name}
        maxLength={40}
        onChange={(e) => setName(e.target.value)}
      />
      <TextField
        label="Web address"
        placeholder="wikipedia.org"
        inputMode="url"
        autoFocus
        value={text}
        error={text.trim() && !url ? 'Use a secure (https) address' : undefined}
        onChange={(e) => setText(e.target.value)}
      />
      <Segmented<EmbedMode>
        label="Show as"
        value={mode}
        onChange={setChosen}
        options={[
          { value: 'page', label: 'Live page' },
          { value: 'link', label: 'Shortcut tile' },
        ]}
      />
      {mode === 'page' && (
        <Switch label="Mobile view" description="Show the site as it looks on a phone" checked={mobile} onChange={setMobile} />
      )}
      {url && mode === 'link' ? (
        <SiteTile url={url} title={name.trim() || nameFrom(url)} />
      ) : url ? (
        <EmbedFrame url={url} mobile={mobile} className="h-64" />
      ) : (
        <div className="grid h-64 place-items-center rounded-field border border-dashed border-line-strong px-6 text-center text-sm text-fg-subtle">
          Type an address to see a preview.
        </div>
      )}
      {url && canUnblock() && (
        <div className="grid gap-1.5">
          <Switch
            label="Let this site load here"
            description="For sites that stay blank. Chrome asks for this one site only."
            checked={allow}
            onChange={toggleAllow}
          />
          {denied && <p className="text-xs text-fg-subtle">Access wasn’t given, so nothing changed.</p>}
          {allow && (
            <p className="text-xs text-fg-subtle">
              Stilltab removes this site’s “no framing” headers, only when it is shown inside Stilltab, and gives the access back if you
              remove the widget. Sites that sign you in may still show a logged-out page.
            </p>
          )}
        </div>
      )}
      <p className="text-xs text-fg-subtle">
        {url && defaultMode(url) === 'link' && !allow
          ? 'This site refuses to be shown inside another page, so it is added as a shortcut tile.'
          : 'If the page stays blank, the site refuses to be shown inside another page: switch it to a shortcut tile. Drag the widget’s edges to resize it.'}
      </p>
      <div className="flex justify-end">
        <Button type="submit" variant="primary" icon={<Globe size={14} />} disabled={!url}>
          Add website
        </Button>
      </div>
    </form>
  )
}
