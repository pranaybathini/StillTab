import type { FocusMode, FocusState, Workspace } from '../types'
import { dayKey } from '../time'
import { mergeWorkspace, WORKSPACE_VERSION } from '../workspace'

/**
 * Pure focus-timer transitions. Every function takes `now` explicitly and
 * derives state from timestamps, never from counting ticks, so closing and
 * reopening the tab (or, later, waking a service worker) keeps a session
 * accurate.
 */

const CLEARED = { endsAt: undefined, remainingMs: undefined, plannedMs: undefined } as const
export const MIN_MINUTES = 1
export const MAX_MINUTES = 180
export const clampMinutes = (m: number): number => Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(m * 60) / 60))

export const remainingMs = (f: FocusState, now: number): number => {
  if (f.status === 'running' && f.endsAt) return Math.max(0, f.endsAt - now)
  if (f.status === 'paused') return f.remainingMs ?? 0
  return f.durations[f.mode] * 60_000
}

export const isFinished = (f: FocusState, now: number): boolean => f.status === 'running' && remainingMs(f, now) <= 0

export const start = (f: FocusState, now: number, mode: FocusMode = f.mode): FocusState => {
  const ms = f.durations[mode] * 60_000
  return { ...f, mode, status: 'running', endsAt: now + ms, plannedMs: ms, remainingMs: undefined }
}

export const pause = (f: FocusState, now: number): FocusState =>
  f.status === 'running' && f.endsAt ? { ...f, status: 'paused', remainingMs: Math.max(0, f.endsAt - now), endsAt: undefined } : f

export const resume = (f: FocusState, now: number): FocusState =>
  f.status === 'paused' ? { ...f, status: 'running', endsAt: now + (f.remainingMs ?? 0), remainingMs: undefined } : f

export const reset = (f: FocusState): FocusState => ({ ...f, status: 'idle', ...CLEARED })

export const setMode = (f: FocusState, mode: FocusMode): FocusState => ({ ...f, mode, status: 'idle', ...CLEARED })

/** Every fourth completed focus session of the day earns a long break. */
export const SESSIONS_BEFORE_LONG_BREAK = 4

export const complete = (f: FocusState, now: Date): FocusState => {
  const key = dayKey(now)
  const history = f.mode === 'focus' ? { ...f.history, [key]: (f.history[key] ?? 0) + 1 } : f.history
  const doneToday = history[key] ?? 0
  const next: FocusMode = f.mode === 'focus' ? (doneToday % SESSIONS_BEFORE_LONG_BREAK === 0 ? 'long' : 'short') : 'focus'
  return { ...f, history, mode: next, status: 'idle', ...CLEARED }
}

/** Set the time for the current session: the default length when idle, the time left otherwise. */
export const setMinutes = (f: FocusState, minutes: number, now: number): FocusState => {
  const m = clampMinutes(minutes)
  const ms = m * 60_000
  if (f.status === 'idle') return { ...f, durations: { ...f.durations, [f.mode]: m } }
  if (f.status === 'paused') return { ...f, remainingMs: ms, plannedMs: Math.max(f.plannedMs ?? 0, ms) }
  const elapsed = (f.plannedMs ?? ms) - Math.max(0, (f.endsAt ?? now) - now)
  return { ...f, endsAt: now + ms, plannedMs: elapsed + ms }
}

/** Detach a task from the session, used when the task is deleted. */
export const detachTask = (f: FocusState, taskId: string): FocusState => (f.taskId === taskId ? { ...f, taskId: undefined } : f)

/** When the running session ends (ms since epoch), or undefined if no alarm is needed. */
export const alarmAt = (f: FocusState): number | undefined => (f.status === 'running' ? f.endsAt : undefined)

/** Whether a session is running and its end time has passed. */
export const isDue = (f: FocusState, now: number): boolean => f.status === 'running' && f.endsAt !== undefined && f.endsAt <= now

/**
 * Idempotent completion: only completes a running session whose end has passed,
 * otherwise returns the same object. Safe for both the page and the service
 * worker to call, so a session is never counted twice.
 */
export const completeIfDue = (f: FocusState, now: number): FocusState => (isDue(f, now) ? complete(f, new Date(now)) : f)

/**
 * Service-worker helper: takes the raw persisted value (zustand's `{state, version}` JSON),
 * completes a due session and returns the new JSON, or null when nothing changed
 * (missing/invalid data, or no due session). `completedMode` is the mode that just finished.
 */
export const completeDueInStored = (
  raw: string | null | undefined,
  defaults: Workspace,
  now: number,
): { json: string; completedMode: FocusMode } | null => {
  if (!raw) return null
  let parsed: { state?: unknown; version?: unknown }
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (!parsed || typeof parsed !== 'object' || parsed.state === undefined) return null
  const ws = mergeWorkspace(parsed.state, defaults)
  if (!isDue(ws.focus, now)) return null
  const completedMode = ws.focus.mode
  const next = { ...ws, focus: complete(ws.focus, new Date(now)) }
  return {
    json: JSON.stringify({ state: next, version: typeof parsed.version === 'number' ? parsed.version : WORKSPACE_VERSION }),
    completedMode,
  }
}

/** Sessions in the last 7 days (today included) and the run of consecutive days, ending today or yesterday, with at least one. */
export const stats = (history: Record<string, number>, today = new Date()): { week: number; streak: number } => {
  const key = (back: number) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  let week = 0
  for (let i = 0; i < 7; i++) week += history[key(i)] ?? 0
  let streak = 0
  // A day with no session yet today does not break a streak that ran up to yesterday.
  for (let i = (history[key(0)] ?? 0) > 0 ? 0 : 1; (history[key(i)] ?? 0) > 0; i++) streak++
  return { week, streak }
}
