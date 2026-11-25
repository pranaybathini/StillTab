import { useState } from 'react'
import { siteName as nameFrom } from '@stilltab/core'
import { Globe } from 'lucide-react'
import { Button, Switch, TextField } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { defaultMode, EmbedFrame, httpsUrl, SiteTile, type EmbedMode } from '@/features/widgets/tools/EmbedWidget'
import { Segmented } from '@stilltab/ui'

/** Makes a widget that shows one website, with a live preview. Each one is its own copy of the Web page widget. */
export function WebsiteBuilder({ onDone }: { onDone: () => void }) {
  const addCopy = useWorkspace((s) => s.addCopy)
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [mobile, setMobile] = useState(false)
  const url = httpsUrl(text)
  const [chosen, setChosen] = useState<EmbedMode | null>(null)
  const mode: EmbedMode = chosen ?? (url ? defaultMode(url) : 'page')

  const add = () => {
    if (!url) return
    addCopy('embed', { url, mobile, mode, title: name.trim().slice(0, 40) || nameFrom(url) })
    onDone()
  }

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        add()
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
      <p className="text-xs text-fg-subtle">
        {url && defaultMode(url) === 'link'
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
