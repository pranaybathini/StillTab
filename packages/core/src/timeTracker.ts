/** The Time tracker widget's data and rules. Stored in the widget's bucket; one item runs at a time. */
export type TrackerItem = { id: string; label: string; ms: number }
export type TrackerState = { items: TrackerItem[]; running: { id: string; since: number } | null }

export const EMPTY_TRACKER: TrackerState = { items: [], running: null }
export const MAX_TRACKED = 12

/** Reads whatever was stored, tolerating anything: unknown shapes become an empty tracker. */
export const readTracker = (raw: unknown): TrackerState => {
  if (!raw || typeof raw !== 'object') return EMPTY_TRACKER
  const r = raw as { items?: unknown; running?: unknown }
  const items = (Array.isArray(r.items) ? r.items : []).flatMap((i): TrackerItem[] => {
    const x = i as Partial<TrackerItem> | null
    return x && typeof x.id === 'string' && typeof x.label === 'string' && Number.isFinite(x.ms) && (x.ms as number) >= 0
      ? [{ id: x.id, label: x.label.slice(0, 40), ms: x.ms as number }]
      : []
  })
  const run = r.running as { id?: unknown; since?: unknown } | null
  const running =
    run && typeof run.id === 'string' && Number.isFinite(run.since) && items.some((i) => i.id === run.id)
      ? { id: run.id, since: run.since as number }
      : null
  return { items: items.slice(0, MAX_TRACKED), running }
}

/** Time on one item, counting the live stretch when it is the running one. */
export const elapsed = (s: TrackerState, id: string, now: number): number => {
  const item = s.items.find((i) => i.id === id)
  if (!item) return 0
  return item.ms + (s.running?.id === id ? Math.max(0, now - s.running.since) : 0)
}

/** Banks the running stretch into its item and stops the clock. */
const settle = (s: TrackerState, now: number): TrackerState =>
  s.running ? { items: s.items.map((i) => (i.id === s.running!.id ? { ...i, ms: elapsed(s, i.id, now) } : i)), running: null } : s

/** Starts an item (stopping any other); pressing the running one pauses it. */
export const toggle = (s: TrackerState, id: string, now: number): TrackerState => {
  if (!s.items.some((i) => i.id === id)) return s
  const wasRunning = s.running?.id === id
  const settled = settle(s, now)
  return wasRunning ? settled : { ...settled, running: { id, since: now } }
}

export const addItem = (s: TrackerState, label: string, id: string): TrackerState => {
  const text = label.replace(/\s+/g, ' ').trim().slice(0, 40)
  return !text || s.items.length >= MAX_TRACKED ? s : { ...s, items: [...s.items, { id, label: text, ms: 0 }] }
}

export const removeItem = (s: TrackerState, id: string): TrackerState => ({
  items: s.items.filter((i) => i.id !== id),
  running: s.running?.id === id ? null : s.running,
})

export const resetItem = (s: TrackerState, id: string, now: number): TrackerState => {
  const settled = settle(s, now)
  return { ...settled, items: settled.items.map((i) => (i.id === id ? { ...i, ms: 0 } : i)) }
}

/** 1:05:09 or 5:09. */
export const formatElapsed = (ms: number): string => {
  const t = Math.floor(Math.max(0, ms) / 1000)
  const h = Math.floor(t / 3600)
  const m = Math.floor((t % 3600) / 60)
  const sec = String(t % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}
