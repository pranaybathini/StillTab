import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Check, Film, ImagePlus, Trash2 } from 'lucide-react'
import { Button, cn, Slider } from '@stilltab/ui'
import { BACKGROUNDS, LIVE_BACKGROUNDS, PHOTO_CATEGORIES, thumbUrl, videoUrl, type Background } from '@/data/backgrounds'
import { checkVideoFile, VIDEO_PROBLEM_TEXT } from '@stilltab/core'
import { compressImage, videoPoster } from '@/shared/platform/image'
import { customVideo, MediaStoreError } from '@/shared/platform/mediaStore'
import { customBackground } from '@/shared/platform/storage'
import { DEFAULT_BACKGROUND_ID } from '@/data/backgrounds'
import { useWorkspace } from '@/state/store'
import { Section } from '../Section'
import { SolidColorPicker } from './SolidColorPicker'
import { DailyPhotoSection } from './DailyPhotoSection'

export function BackgroundTab() {
  const backgroundId = useWorkspace((s) => s.backgroundId)
  const readability = useWorkspace((s) => s.readability)
  const blur = useWorkspace((s) => s.blur)
  const set = useWorkspace((s) => s.set)
  const [error, setError] = useState<string>()
  const hasCustom = !!useSyncExternalStore(customBackground.subscribe, customBackground.get)
  const fileRef = useRef<HTMLInputElement>(null)
  const [hasVideo, setHasVideo] = useState(false)
  const [busy, setBusy] = useState(false)
  const videoRef = useRef<HTMLInputElement>(null)
  const videos = BACKGROUNDS.filter((b) => b.kind === 'video')
  useEffect(() => {
    const read = () => void customVideo.has().then(setHasVideo)
    read()
    return customVideo.subscribe(read)
  }, [])
  const papers = BACKGROUNDS.filter((b) => b.kind === 'paper')

  const onFile = async (file?: File) => {
    setError(undefined)
    if (!file) return
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError('Choose a JPEG, PNG or WebP image.')
    if (file.size > 15 * 1024 * 1024) return setError('That image is over 15 MB. Choose a smaller one.')
    try {
      const data = await compressImage(file)
      if (!(await customBackground.set(data))) return setError('There isn’t enough space on this device to keep that image.')
      set('backgroundId', 'custom')
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const onVideo = async (file?: File) => {
    setError(undefined)
    if (!file) return
    const problem = checkVideoFile(file)
    if (problem) return setError(VIDEO_PROBLEM_TEXT[problem])
    setBusy(true)
    try {
      await customVideo.save(file, await videoPoster(file))
      setHasVideo(true)
      set('backgroundId', 'customVideo')
    } catch (e) {
      setError(e instanceof MediaStoreError || e instanceof Error ? e.message : 'That video could not be saved.')
    } finally {
      setBusy(false)
      if (videoRef.current) videoRef.current.value = ''
    }
  }

  const removeVideo = async () => {
    setError(undefined)
    try {
      await customVideo.clear()
      setHasVideo(false)
      if (backgroundId === 'customVideo') set('backgroundId', DEFAULT_BACKGROUND_ID)
    } catch {
      setError('The video could not be removed. Try again.')
    }
  }

  return (
    <>
      <DailyPhotoSection />
      {PHOTO_CATEGORIES.map((c) => {
        const items = BACKGROUNDS.filter((b) => b.kind === 'photo' && b.category === c.id)
        return (
          items.length > 0 && (
            <Section key={c.id} title={c.title}>
              <div className="grid grid-cols-2 gap-2">
                {items.map((b) => (
                  <Swatch key={b.id} bg={b} selected={backgroundId === b.id} onSelect={() => set('backgroundId', b.id)} />
                ))}
              </div>
            </Section>
          )
        )
      })}
      <Section title="Live" hint="Animated scenes drawn on the fly. Nothing downloaded, paused when the tab is hidden.">
        <div className="grid grid-cols-2 gap-2">
          {LIVE_BACKGROUNDS.map((b) => (
            <Swatch key={b.id} bg={b} selected={backgroundId === b.id} onSelect={() => set('backgroundId', b.id)} />
          ))}
        </div>
      </Section>
      {videos.length > 0 && (
        <Section title="Video" hint="Muted and looping. Paused when the tab is hidden.">
          <div className="grid grid-cols-2 gap-2">
            {videos.map((b) => (
              <Swatch key={b.id} bg={b} selected={backgroundId === b.id} onSelect={() => set('backgroundId', b.id)} />
            ))}
          </div>
        </Section>
      )}
      <Section title="Plain" hint="Pick one, or choose your own colour.">
        <div className="grid grid-cols-4 gap-2">
          {papers.map((b) => (
            <Swatch key={b.id} bg={b} selected={backgroundId === b.id} onSelect={() => set('backgroundId', b.id)} compact />
          ))}
        </div>
        <SolidColorPicker />
      </Section>
      <Section title="Your own photo" hint="Kept on this device only.">
        <div className="flex gap-2">
          <Button icon={<ImagePlus size={16} />} onClick={() => fileRef.current?.click()} className="flex-1">
            {hasCustom ? 'Replace photo' : 'Upload a photo'}
          </Button>
          {hasCustom && (
            <Button
              variant={backgroundId === 'custom' ? 'primary' : 'secondary'}
              onClick={() => set('backgroundId', 'custom')}
              aria-pressed={backgroundId === 'custom'}
            >
              {backgroundId === 'custom' ? 'In use' : 'Use it'}
            </Button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        {error && <p className="text-sm text-danger">{error}</p>}
      </Section>
      <Section
        title="Your own video"
        hint="MP4 or WebM, up to 60 MB. Kept on this device only; shown as a still if you prefer reduced motion."
      >
        <div className="flex gap-2">
          <Button icon={<Film size={16} />} onClick={() => videoRef.current?.click()} disabled={busy} className="flex-1">
            {busy ? 'Saving…' : hasVideo ? 'Replace video' : 'Upload a video'}
          </Button>
          {hasVideo && (
            <>
              <Button
                variant={backgroundId === 'customVideo' ? 'primary' : 'secondary'}
                onClick={() => set('backgroundId', 'customVideo')}
                aria-pressed={backgroundId === 'customVideo'}
              >
                {backgroundId === 'customVideo' ? 'In use' : 'Use it'}
              </Button>
              <Button variant="ghost" icon={<Trash2 size={16} />} onClick={removeVideo} aria-label="Remove video" />
            </>
          )}
        </div>
        <input ref={videoRef} type="file" accept="video/mp4,video/webm" hidden onChange={(e) => onVideo(e.target.files?.[0])} />
      </Section>
      <Section title="Readability" hint="Soften a busy photo so the clock and widgets stand out.">
        <Slider
          label="Shade over the photo"
          min={0}
          max={0.4}
          step={0.02}
          value={readability}
          onChange={(v) => set('readability', v)}
          format={(v) => (v < 0.08 ? 'Light' : v < 0.22 ? 'Medium' : 'Deep')}
        />
        <Slider
          label="Blur the photo"
          min={0}
          max={24}
          step={1}
          value={blur}
          onChange={(v) => set('blur', v)}
          format={(v) => (v === 0 ? 'Off' : v < 8 ? 'Soft' : v < 16 ? 'Hazy' : 'Frosted')}
        />
      </Section>
    </>
  )
}

function Swatch({ bg, selected, onSelect, compact }: { bg: Background; selected: boolean; onSelect: () => void; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={bg.title}
      title={bg.title}
      className={cn(
        'group relative overflow-hidden rounded-[14px] text-left outline-offset-2 transition-shadow duration-200',
        compact ? 'aspect-square' : 'aspect-[4/3]',
        selected ? 'shadow-[0_0_0_2px_var(--st-accent)]' : 'hover:shadow-[0_0_0_1px_var(--st-line-strong)]',
      )}
      style={{ backgroundColor: bg.tone, backgroundImage: bg.kind === 'live' ? bg.preview : undefined }}
    >
      {(bg.kind === 'photo' || bg.kind === 'video') && (
        <img
          src={bg.kind === 'photo' ? thumbUrl(bg) : videoUrl(bg).poster}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-calm group-hover:scale-[1.03]"
        />
      )}
      {!compact && (
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-2.5 pt-6 pb-2 text-xs font-medium text-white">
          {bg.title}
        </span>
      )}
      {selected && (
        <span className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-accent text-accent-fg">
          <Check size={12} strokeWidth={3} />
        </span>
      )}
    </button>
  )
}
