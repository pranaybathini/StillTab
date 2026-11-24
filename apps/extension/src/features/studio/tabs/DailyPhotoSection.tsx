import { useState } from 'react'
import { CalendarDays, Download, RefreshCw, SkipForward, Trash2 } from 'lucide-react'
import { localDay } from '@stilltab/core'
import { Button } from '@stilltab/ui'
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
    <Section title="Daily photo" hint="A new landscape photo each day from Wikimedia Commons. Off by default; fetched only while selected.">
      {!active ? (
        <Button size="sm" icon={<CalendarDays size={14} />} onClick={turnOn}>
          Turn on daily photo
        </Button>
      ) : (
        <>
          <p className="text-xs text-fg-muted" aria-live="polite">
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
            <Button size="sm" variant="secondary" icon={<RefreshCw size={14} />} onClick={useNow} disabled={busy !== null}>
              {busy === 'now' ? 'Working…' : 'Today’s photo'}
            </Button>
            <Button size="sm" variant="secondary" icon={<SkipForward size={14} />} onClick={skip} disabled={busy !== null}>
              {busy === 'skip' ? 'Finding another…' : 'Skip to another'}
            </Button>
            <Button size="sm" variant="secondary" icon={<Download size={14} />} onClick={save} disabled={busy !== null || !credit}>
              Save as my photo
            </Button>
          </div>
        </>
      )}
      <div>
        <Button size="sm" variant="ghost" icon={<Trash2 size={14} />} onClick={remove}>
          Remove cached daily photos
        </Button>
      </div>
      {note && (
        <p className="text-xs text-fg-muted" role="status">
          {note}
        </p>
      )}
    </Section>
  )
}
