import { useEffect, useRef, useState } from 'react'
import { SHORTCUT_ICONS } from '@/data/shortcutIcons'
import { hostOf, normaliseUrl, shortcuts as shortcutRules, type Shortcut } from '@stilltab/core'
import { Button, cn, Dialog, TextField } from '@stilltab/ui'
import { useToast } from '@/shared/toast/toastStore'
import { useWorkspace } from '@/state/store'
import { ShortcutGlyph, SiteIcon } from './Shortcuts'
import { QuickLinksPicker } from '@/shared/quicklinks/QuickLinksPicker'
import { ArrowLeft, ArrowRight } from 'lucide-react'

type Props = { value: Shortcut | 'new' | null; onClose: () => void }

const titleFromHost = (url: string) => {
  const host = hostOf(url).split('.')
  const core = host.length > 2 ? host[host.length - 2] : host[0]
  return core ? core.charAt(0).toUpperCase() + core.slice(1) : ''
}

export function ShortcutDialog({ value, onClose }: Props) {
  const save = useWorkspace((s) => s.saveShortcut)
  const remove = useWorkspace((s) => s.removeShortcut)
  const restore = useWorkspace((s) => s.restoreShortcut)
  const shortcuts = useWorkspace((s) => s.shortcuts)
  const move = useWorkspace((s) => s.moveShortcut)
  const toast = useToast((s) => s.show)

  const existing = value && value !== 'new' ? value : null
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  // null = not chosen yet: a new shortcut gets a line icon suggested from its address.
  const [chosen, setChosen] = useState<string | undefined | null>(null)
  const [customIcon, setCustomIcon] = useState<string>()
  const uploadRef = useRef<HTMLInputElement>(null)
  const [folder, setFolder] = useState('')
  const [error, setError] = useState<string>()

  useEffect(() => {
    setUrl(existing?.url ?? '')
    setTitle(existing?.title ?? '')
    setChosen(existing ? existing.icon : null)
    setCustomIcon(existing?.customIcon)
    setFolder(existing?.folder ?? '')
    setError(undefined)
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = () => {
    const href = normaliseUrl(url)
    if (!href) return setError('Enter a web address, like nytimes.com')
    const name = title.trim() || titleFromHost(href)
    const icon = chosen === null ? shortcutRules.suggestIcon(href) : chosen
    save({
      id: existing?.id,
      url: href,
      title: name,
      icon,
      customIcon,
      folder: shortcutRules.cleanFolder(folder),
      monogram: icon === 'letter' ? existing?.monogram : undefined,
    })
    onClose()
  }

  const onRemove = () => {
    if (!existing) return
    const index = shortcuts.findIndex((s) => s.id === existing.id)
    remove(existing.id)
    onClose()
    toast({ message: `Removed ${existing.title}`, action: { label: 'Undo', run: () => restore(existing, index) } })
  }

  const position = existing ? shortcuts.findIndex((s) => s.id === existing.id) : -1
  const icon = chosen === null ? (normaliseUrl(url) ? shortcutRules.suggestIcon(normaliseUrl(url)!) : undefined) : chosen
  const previewTitle = title.trim() || (normaliseUrl(url) ? titleFromHost(normaliseUrl(url)!) : 'Site')

  return (
    <Dialog
      open={value !== null}
      onClose={onClose}
      title={existing ? 'Edit shortcut' : 'Add a shortcut'}
      footer={
        <>
          {existing && (
            <Button variant="danger" onClick={onRemove} className="mr-auto">
              Remove
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit}>
            {existing ? 'Save' : 'Add shortcut'}
          </Button>
        </>
      }
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <TextField
          label="Web address"
          value={url}
          autoFocus
          inputMode="url"
          placeholder="nytimes.com"
          onChange={(e) => {
            setUrl(e.target.value)
            setError(undefined)
          }}
          error={error}
        />
        <TextField label="Name" value={title} placeholder={previewTitle} onChange={(e) => setTitle(e.target.value)} />
        <div>
          <TextField
            label="Folder (optional)"
            value={folder}
            maxLength={24}
            list="st-folders"
            placeholder="Work, Reading…"
            onChange={(e) => setFolder(e.target.value)}
          />
          <datalist id="st-folders">
            {shortcutRules.folderNames(shortcuts).map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </div>
        {!existing && (
          <QuickLinksPicker
            onPick={(l) => {
              setUrl(l.url)
              setTitle(l.title)
              setError(undefined)
            }}
          />
        )}
        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-sm text-fg-muted">
            Icon <span className="text-fg-subtle">(a simple line icon is picked for you)</span>
          </legend>
          <div className="grid grid-cols-7 gap-1.5">
            <IconChoice
              selected={!icon && !customIcon}
              onClick={() => {
                setCustomIcon(undefined)
                setChosen(undefined)
              }}
              label="Site icon"
            >
              {normaliseUrl(url) ? (
                <SiteIcon url={normaliseUrl(url)!} title={previewTitle} size={16} />
              ) : (
                <span className="text-[0.7rem] font-medium leading-none">Auto</span>
              )}
            </IconChoice>
            <IconChoice
              selected={icon === 'letter' && !customIcon}
              onClick={() => {
                setCustomIcon(undefined)
                setChosen('letter')
              }}
              label="First letter"
            >
              <ShortcutGlyph s={{ title: previewTitle, icon: 'letter' }} size={16} />
            </IconChoice>
            {Object.entries(SHORTCUT_ICONS).map(([key, Icon]) => (
              <IconChoice
                key={key}
                selected={icon === key && !customIcon}
                onClick={() => {
                  setCustomIcon(undefined)
                  setChosen(key)
                }}
                label={key}
              >
                <Icon size={16} strokeWidth={1.7} />
              </IconChoice>
            ))}
            <IconChoice selected={!!customIcon} onClick={() => uploadRef.current?.click()} label="Upload icon">
              {customIcon ? (
                <img src={customIcon} alt="" className="size-6 object-contain" />
              ) : (
                <span className="text-[0.65rem]">Upload</span>
              )}
            </IconChoice>
          </div>
          <input
            ref={uploadRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label="Upload a shortcut icon"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              if (file.size > 5_000_000) {
                setError('Choose an image under 5 MB')
                e.target.value = ''
                return
              }
              try {
                const image = new Image()
                image.src = URL.createObjectURL(file)
                await image.decode()
                const canvas = document.createElement('canvas')
                canvas.width = 96
                canvas.height = 96
                const scale = Math.min(96 / image.naturalWidth, 96 / image.naturalHeight)
                const width = image.naturalWidth * scale
                const height = image.naturalHeight * scale
                canvas.getContext('2d')?.drawImage(image, (96 - width) / 2, (96 - height) / 2, width, height)
                URL.revokeObjectURL(image.src)
                const data = canvas.toDataURL('image/webp', 0.82)
                if (data.length > 40_000) throw new Error('image too large after compression')
                setCustomIcon(data)
                setChosen(undefined)
                setError(undefined)
              } catch {
                setError('That image could not be loaded. Try a PNG, JPEG, or WebP file.')
              }
              e.target.value = ''
            }}
          />
          <p className="text-xs text-fg-subtle">Upload PNG, JPEG or WebP. It is resized and stored on this device with the shortcut.</p>
        </fieldset>
        {existing && shortcuts.length > 1 && (
          <div className="flex items-center gap-2">
            <span className="mr-auto text-sm text-fg-muted">Position</span>
            <Button variant="ghost" onClick={() => move(existing.id, position - 1)} disabled={position <= 0}>
              <ArrowLeft size={14} aria-hidden /> Move left
            </Button>
            <Button variant="ghost" onClick={() => move(existing.id, position + 1)} disabled={position >= shortcuts.length - 1}>
              Move right <ArrowRight size={14} aria-hidden />
            </Button>
          </div>
        )}
        <button type="submit" hidden />
      </form>
    </Dialog>
  )
}

function IconChoice({
  selected,
  onClick,
  label,
  children,
}: {
  selected: boolean
  onClick: () => void
  label: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      title={label}
      onClick={onClick}
      className={cn(
        'grid aspect-square place-items-center rounded-field transition-colors duration-150',
        selected ? 'bg-accent text-accent-fg' : 'bg-surface-sunken text-fg-muted hover:bg-surface-hover hover:text-fg',
      )}
    >
      {children}
    </button>
  )
}
