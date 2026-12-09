/**
 * What the command palette remembers on this device: a short list of recently used results (for ranking) and the
 * user's own bangs. One storage key (`stilltab:palette`), outside the workspace, so it never rides along in
 * backups or profiles. The caller passes the clock and validation lives in `@stilltab/core`.
 */
const KEY = 'stilltab:palette'

type Local = { get(k: string): Promise<Record<string, unknown>>; set(i: Record<string, unknown>): Promise<void> }
const chromeLocal = (): Local | undefined =>
  (globalThis as { chrome?: { runtime?: { id?: string }; storage?: { local?: Local } } }).chrome?.storage?.local

export const loadPaletteData = async (): Promise<unknown> => {
  try {
    const local = chromeLocal()
    const raw = local ? (await local.get(KEY))[KEY] : window.localStorage.getItem(KEY)
    return typeof raw === 'string' ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const savePaletteData = async (data: unknown): Promise<void> => {
  try {
    const raw = JSON.stringify(data)
    const local = chromeLocal()
    if (local) await local.set({ [KEY]: raw })
    else window.localStorage.setItem(KEY, raw)
  } catch {
    // Storage full or blocked: the palette still works, it just forgets.
  }
}
