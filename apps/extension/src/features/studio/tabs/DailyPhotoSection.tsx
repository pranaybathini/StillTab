import { useState } from 'react'
import { CalendarDays, Download, RefreshCw, SkipForward, Trash2 } from 'lucide-react'
import { localDay } from '@stilltab/core'
import { Button, cn } from '@stilltab/ui'
import { DAILY_BACKGROUND, DEFAULT_BACKGROUND_ID } from '@/data/backgrounds'
import { compressImage } from '@/shared/platform/image'
import { clearDailyPhotos, latestDailyPhoto, notifyDailyPhotoChange, refreshDailyNow, skipDailyPhoto } from '@/shared/platform/dailyPhoto'
import { customBackground } from '@/shared/platform/storage'
import { useDailyPhoto } from '@/state/dailyPhoto'
import { useWorkspace } from '@/state/store'
import { Section } from '../Section'

const link = 'underline underline-offset-2 hover:text-fg'

/**
 * Opt-in daily photo. Off until the person presses "Turn on", after reading exactly what is requested.
 * While another background is chosen nothing is fetched; cached photos stay until removed here.
 */
export function DailyPhotoSection() {
  const active = useWorkspace((s) => s.backgroundId === DAILY_BACKGROUND.id)
  const set = useWorkspace((s) => s.set)
  const { credit, day } = useDailyPhoto(active)
  const [busy, setBusy] = useState<null | 'now' | 'skip' | 'save'>(null)
  const [note, setNote] = useState<string>()

  const offline = typeof navigator !== 'undefined' && navigator.onLine === false

  const turnOn = () => {
    setNote(undefined)
    set('backgroundId', DAILY_BACKGROUND.id)
  }

  const useNow = async () => {
    setBusy('now')
    setNote(undefined)
    const r = await refreshDailyNow({ force: !credit || day !== localDay(new Date()) })
    notifyDailyPhotoChange()
    setNote(r.status === 'failed' ? 'Couldn’t get a new photo just now. The last one stays. Stilltab will try again later.' : offline ? 'You’re offline. Showing the last photo.' : undefined)
    setBusy(null)
  }

  const skip = async () => {
    setBusy('skip')
    setNote(undefined)
    const r = await skipDailyPhoto()
    notifyDailyPhotoChange()
    if (r.status !== 'fresh') setNote(offline ? 'You’re offline, so there is nothing new to skip to.' : 'Couldn’t get another photo just now. The last one stays.')
    setBusy(null)
  }

  const save = async () => {
    setBusy('save')
    setNote(undefined)
    try {
      const p = await latestDailyPhoto()
      if (!p) throw new Error('none')
      const data = await compressImage(new File([p.blob], 'daily.jpg', { type: p.blob.type }))
      if (!(await customBackground.set(data))) throw new Error('space')
      set('backgroundId', 'custom')
      setNote(`Saved as your own photo, and no longer refreshes. Credit: “${p.credit.title}” by ${p.credit.author}, ${p.credit.licence}, ${p.credit.pageUrl}`)
    } catch (e) {
      setNote((e as Error).message === 'space' ? 'There isn’t enough space on this device to keep that image.' : 'That photo could not be saved.')
    }
    setBusy(null)
  }

  const remove = async () => {
    setNote(undefined)
    await clearDailyPhotos()
    if (active) set('backgroundId', DEFAULT_BACKGROUND_ID)
    setNote('Removed. Stilltab went back to a built-in photo so nothing downloads again until you turn Daily photo on.')
  }

  return (
    <Section title="Daily photo" hint="A new landscape photo each day. Off by default.">
      <div className={cn('rounded-[14px] border border-line p-3 text-sm text-fg-muted', active && 'border-accent/40')}>
        <p className="font-medium text-fg">What happens if you turn it on</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4">
          <li>
            Once a day, when you open a new tab, Stilltab downloads one photo from{' '}
            <a className={link} href="https://commons.wikimedia.org" target="_blank" rel="noreferrer noopener">
              Wikimedia Commons
            </a>{' '}
            (<span className="font-mono text-xs">commons.wikimedia.org</span> to pick it, <span className="font-mono text-xs">thumb.wikimedia.org</span> for the image). Only
            freely reusable landscape photos are used, and the photographer and licence are shown on screen.
          </li>
          <li>
            The request is anonymous: no account, no cookies, no referrer and no Stilltab identifier are sent. Wikimedia sees your IP address and browser type, as any website would.
          </li>
          <li>The photo is shrunk and kept on this device (the last 3 days), so it still shows offline. A new one appears on your next tab, never mid-view.</li>
          <li>Choose any other background to stop. Nothing is fetched unless Daily photo is selected.</li>
        </ul>
      </div>
      {!active ? (
        <Button icon={<CalendarDays size={16} />} onClick={turnOn}>
          Turn on daily photo
        </Button>
      ) : (
        <>
          <p className="text-sm text-fg-muted" aria-live="polite">
            {credit ? (
              <>
                Today’s photo: <a className={link} href={credit.pageUrl} target="_blank" rel="noreferrer noopener">{credit.title}</a> by {credit.author}, {credit.licence}.
              </>
            ) : offline ? (
              'You’re offline. The first photo arrives when you’re back online.'
            ) : (
              'Fetching your first photo…'
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={<RefreshCw size={16} />} onClick={useNow} disabled={busy !== null}>
              {busy === 'now' ? 'Working…' : 'Use today’s photo'}
            </Button>
            <Button variant="secondary" icon={<SkipForward size={16} />} onClick={skip} disabled={busy !== null}>
              {busy === 'skip' ? 'Finding another…' : 'Skip to another'}
            </Button>
            <Button variant="secondary" icon={<Download size={16} />} onClick={save} disabled={busy !== null || !credit}>
              Save this photo to my own photo
            </Button>
          </div>
        </>
      )}
      <div>
        <Button variant="ghost" icon={<Trash2 size={16} />} onClick={remove}>
          Remove cached daily photos
        </Button>
      </div>
      {note && (
        <p className="text-sm text-fg-muted" role="status">
          {note}
        </p>
      )}
    </Section>
  )
}
