import { useCallback, useEffect, useMemo, useState } from 'react'
import { createTodoistSource, dayKey, sortDue, TODOIST_ORIGIN, type Fetcher, type SourceTask } from '@stilltab/core'
import { hasOrigin } from '@/shared/platform/network'

const fetcher: Fetcher = (url, init) => fetch(url, { ...init, credentials: 'omit' })

/** The Todoist adapter for a token. Swapping services means swapping this one function. */
export const todoistSource = (token: string) => createTodoistSource(token, fetcher)

const REFRESH_MS = 5 * 60_000
const message = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export function useTodoist(token: string) {
  const source = useMemo(() => todoistSource(token), [token])
  const [tasks, setTasks] = useState<SourceTask[]>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()
  const [needsPermission, setNeedsPermission] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    if (!(await hasOrigin(TODOIST_ORIGIN))) {
      setNeedsPermission(true)
      return setLoading(false)
    }
    setNeedsPermission(false)
    try {
      setTasks(await source.listDue())
      setError(undefined)
    } catch (e) {
      setError(message(e))
    }
    setLoading(false)
  }, [source])

  useEffect(() => {
    void refresh()
    const t = window.setInterval(() => document.visibilityState === 'visible' && void refresh(), REFRESH_MS)
    return () => window.clearInterval(t)
  }, [refresh])

  const complete = async (id: string) => {
    const before = tasks
    setTasks((ts) => ts?.filter((t) => t.id !== id))
    try {
      await source.complete(id)
      setError(undefined)
    } catch (e) {
      setTasks(before)
      setError(message(e))
    }
  }

  const add = async (title: string): Promise<boolean> => {
    try {
      const t = await source.add(title)
      setTasks((ts) => [...(ts ?? []), t])
      setError(undefined)
      return true
    } catch (e) {
      setError(message(e))
      return false
    }
  }

  const today = dayKey()
  return { tasks: tasks && sortDue(tasks, today), today, loading, error, needsPermission, refresh, complete, add }
}
