import { useCallback, useEffect, useRef, useState } from 'react'
import { palette } from '@stilltab/core'
import { loadPaletteData, savePaletteData } from '@/shared/platform/paletteStorage'

type Data = { recents: palette.Recent[]; bangs: palette.Bang[] }

const parse = (raw: unknown): Data => {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const recents = Array.isArray(r.recents)
    ? r.recents.filter(
        (x): x is palette.Recent =>
          !!x && typeof x.id === 'string' && x.id.length < 400 && Number.isFinite(x.count) && Number.isFinite(x.last),
      )
    : []
  return { recents: recents.slice(0, palette.MAX_RECENTS), bangs: palette.sanitiseBangs(r.bangs) }
}

/** The palette's small local memory: recents (for ranking) and the user's own bangs. Loaded when the palette opens. */
export function usePaletteData(active: boolean) {
  const [data, setData] = useState<Data>({ recents: [], bangs: [] })
  const ref = useRef(data)
  ref.current = data

  useEffect(() => {
    if (!active) return
    let stale = false
    void loadPaletteData().then((raw) => !stale && setData(parse(raw)))
    return () => {
      stale = true
    }
  }, [active])

  const update = useCallback((fn: (d: Data) => Data) => {
    const next = fn(ref.current)
    ref.current = next
    setData(next)
    void savePaletteData(next)
  }, [])

  return {
    ...data,
    record: useCallback((id: string) => update((d) => ({ ...d, recents: palette.recordUse(d.recents, id, Date.now()) })), [update]),
    saveBangs: useCallback((bangs: palette.Bang[]) => update((d) => ({ ...d, bangs })), [update]),
  }
}
