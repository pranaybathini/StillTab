import {
  DAILY_KEEP_DAYS,
  DAILY_THUMB_WIDTH,
  afterFailure,
  afterSuccess,
  daysToEvict,
  effectiveSalt,
  localDay,
  parseCandidates,
  parseCategoryTitles,
  pickCategory,
  seededOrder,
  shouldRefresh,
  type DailyCandidate,
  type DailyCredit,
  type DailyState,
} from './dailyPhoto'

/** What the refresh needs from the outside world. The extension wires these to fetch, canvas and IndexedDB. */
export type DailyDeps<Blob> = {
  /** Raw JSON for the files in a Commons category. */
  listCategory(category: string): Promise<unknown>
  /** Raw JSON of image info (size, licence, thumbnail URL at `width`) for up to 5 file titles. */
  imageInfo(titles: string[], width: number): Promise<unknown>
  download(url: string): Promise<Blob>
  /** Downscale and re-encode. Null when the bytes are not a usable image (corrupt, too small). */
  process(blob: Blob): Promise<{ blob: Blob; width: number; height: number } | null>
  save(record: { day: string; blob: Blob; width: number; height: number; credit: DailyCredit }): Promise<void>
  listDays(): Promise<string[]>
  remove(day: string): Promise<void>
  loadState(): DailyState
  saveState(s: DailyState): void
}

export type RefreshResult = { status: 'fresh'; day: string } | { status: 'skipped' } | { status: 'failed' }

const BATCH = 5
const MAX_BATCHES = 3
const MAX_DOWNLOADS = 4

/**
 * Fetches today's photo if one is due. Never throws: failures set a backoff and leave the cache untouched,
 * so the last good photo keeps showing. `force` (the user pressing a button) ignores the day gate and the backoff.
 */
export const refreshDailyPhoto = async <B>(
  deps: DailyDeps<B>,
  now: Date,
  opts: { online: boolean; force?: boolean },
): Promise<RefreshResult> => {
  const state = deps.loadState()
  const day = localDay(now)
  if (!opts.online) return { status: 'skipped' }
  if (!opts.force && !shouldRefresh(state, now, true)) return { status: 'skipped' }
  try {
    const salt = effectiveSalt(state, day)
    const titles = parseCategoryTitles(await deps.listCategory(pickCategory(day, salt)))
    if (titles.length === 0) throw new Error('empty category')
    const ordered = seededOrder(titles, `${day}:${salt}`)
    let downloads = 0
    for (let i = 0; i < MAX_BATCHES && i * BATCH < ordered.length && downloads < MAX_DOWNLOADS; i++) {
      const batch = ordered.slice(i * BATCH, (i + 1) * BATCH)
      const candidates: DailyCandidate[] = parseCandidates(await deps.imageInfo(batch, DAILY_THUMB_WIDTH), batch)
      for (const c of candidates) {
        if (downloads >= MAX_DOWNLOADS) break
        downloads++
        let processed: Awaited<ReturnType<DailyDeps<B>['process']>> = null
        try {
          processed = await deps.process(await deps.download(c.imageUrl))
        } catch {
          continue // this one failed: next candidate
        }
        if (!processed || processed.width < processed.height) continue
        await deps.save({ day, blob: processed.blob, width: processed.width, height: processed.height, credit: c.credit })
        for (const old of daysToEvict(await deps.listDays(), DAILY_KEEP_DAYS)) await deps.remove(old).catch(() => undefined)
        deps.saveState(afterSuccess(deps.loadState(), day))
        return { status: 'fresh', day }
      }
    }
    throw new Error('no suitable photo')
  } catch {
    deps.saveState(afterFailure(deps.loadState(), now))
    return { status: 'failed' }
  }
}
