import { TaskSourceError, type SourceTask, type TaskSource } from './tasksource'

/**
 * Todoist adapter (API v1, https://developer.todoist.com/api/v1/). Personal API token as a Bearer header.
 * `fetch` is injected so the rules are testable and core stays free of browser APIs.
 *
 * Endpoints used (from the v1 docs):
 *   GET  /api/v1/tasks/filter?query=...&limit=200   -> { results: Task[], next_cursor: string | null }
 *   POST /api/v1/tasks      { content, due_string } -> Task
 *   POST /api/v1/tasks/{id}/close                   -> 204
 */

export const TODOIST_ORIGIN = 'https://api.todoist.com/*'
const BASE = 'https://api.todoist.com/api/v1'
const MAX_PAGES = 3

export type Fetcher = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const DAY = /^(\d{4}-\d{2}-\d{2})/

/** Todoist JSON -> our task. Tolerant: returns null only when there is no id or title to show. */
export const mapTodoistTask = (raw: unknown): SourceTask | null => {
  if (!isObject(raw)) return null
  const id = typeof raw.id === 'string' ? raw.id : typeof raw.id === 'number' ? String(raw.id) : ''
  const title = typeof raw.content === 'string' ? raw.content.trim() : ''
  if (!id || !title || raw.checked === true || raw.is_deleted === true) return null
  // Todoist priority: 4 is urgent (shown as p1 in its app), 1 is normal.
  const p = Number(raw.priority)
  const priority = (Number.isInteger(p) && p >= 1 && p <= 4 ? p : 1) as SourceTask['priority']
  const due = isObject(raw.due) && typeof raw.due.date === 'string' ? DAY.exec(raw.due.date)?.[1] : undefined
  return { id, title, priority, dueDay: due }
}

/** One page of a paginated list: its tasks and the cursor for the next page, if any. */
export const parseTodoistPage = (raw: unknown): { tasks: SourceTask[]; next?: string } => {
  const list = Array.isArray(raw) ? raw : isObject(raw) && Array.isArray(raw.results) ? raw.results : []
  const tasks = list.flatMap((t) => mapTodoistTask(t) ?? [])
  const next = isObject(raw) && typeof raw.next_cursor === 'string' && raw.next_cursor ? raw.next_cursor : undefined
  return { tasks, next }
}

export const createTodoistSource = (token: string, fetcher: Fetcher): TaskSource => {
  const call = async (path: string, init: { method?: string; body?: unknown } = {}) => {
    let res
    try {
      res = await fetcher(`${BASE}${path}`, {
        method: init.method,
        headers: { Authorization: `Bearer ${token}`, ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      })
    } catch {
      throw new TaskSourceError('network', 'Couldn’t reach Todoist. Check your connection.')
    }
    if (res.status === 401 || res.status === 403)
      throw new TaskSourceError('auth', 'Todoist didn’t accept this token. Check it or paste a new one.')
    if (!res.ok) throw new TaskSourceError('other', `Todoist answered with an error (${res.status}).`)
    return res
  }

  return {
    async listDue() {
      const all: SourceTask[] = []
      let cursor: string | undefined
      for (let page = 0; page < MAX_PAGES; page++) {
        const q = `query=${encodeURIComponent('today | overdue')}&limit=200${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`
        const { tasks, next } = parseTodoistPage(await (await call(`/tasks/filter?${q}`)).json().catch(() => ({})))
        all.push(...tasks)
        if (!next) break
        cursor = next
      }
      return all
    },
    async add(title) {
      const res = await call('/tasks', { method: 'POST', body: { content: title, due_string: 'today' } })
      const task = mapTodoistTask(await res.json().catch(() => null))
      if (!task) throw new TaskSourceError('other', 'Todoist added the task but sent back something unexpected.')
      return task
    },
    async complete(id) {
      await call(`/tasks/${encodeURIComponent(id)}/close`, { method: 'POST' })
    },
  }
}
