import { describe, expect, it } from 'vitest'
import { createTodoistSource, mapTodoistTask, parseTodoistPage, type Fetcher } from './todoist'
import { isOverdue, sortDue, type SourceTask, type TaskSourceError } from './tasksource'

const res = (status: number, body: unknown = {}) => ({ ok: status >= 200 && status < 300, status, json: async () => body })
const recorder = (...replies: ReturnType<typeof res>[]) => {
  const calls: { url: string; init?: Parameters<Fetcher>[1] }[] = []
  const fetcher: Fetcher = async (url, init) => {
    calls.push({ url, init })
    const r = replies.shift()
    if (!r) throw new Error('offline')
    return r
  }
  return { calls, fetcher }
}

describe('mapTodoistTask', () => {
  it('maps the documented fields', () => {
    expect(
      mapTodoistTask({
        id: '6X',
        content: ' Pay rent ',
        checked: false,
        priority: 4,
        due: { date: '2026-03-02', string: 'today', is_recurring: false },
        labels: [],
      }),
    ).toEqual({
      id: '6X',
      title: 'Pay rent',
      priority: 4,
      dueDay: '2026-03-02',
    })
  })
  it('takes the day from a date-time and tolerates missing fields', () => {
    expect(mapTodoistTask({ id: 1, content: 'x', due: { date: '2026-03-02T09:00:00Z' } })).toEqual({
      id: '1',
      title: 'x',
      priority: 1,
      dueDay: '2026-03-02',
    })
    expect(mapTodoistTask({ id: 'a', content: 'x', due: null, priority: 'high' })).toEqual({
      id: 'a',
      title: 'x',
      priority: 1,
      dueDay: undefined,
    })
    expect(mapTodoistTask({ id: 'a', content: 'x', due: { date: 5 } })?.dueDay).toBeUndefined()
  })
  it.each([
    null,
    undefined,
    3,
    'x',
    [],
    {},
    { id: 'a' },
    { content: 'x' },
    { id: 'a', content: '  ' },
    { id: 'a', content: 'x', checked: true },
    { id: 'a', content: 'x', is_deleted: true },
  ])('skips %j', (raw) => expect(mapTodoistTask(raw)).toBeNull())
})

describe('parseTodoistPage', () => {
  it('reads results and the cursor', () => {
    expect(parseTodoistPage({ results: [{ id: '1', content: 'a' }, { nope: 1 }], next_cursor: 'abc.def' })).toEqual({
      tasks: [{ id: '1', title: 'a', priority: 1, dueDay: undefined }],
      next: 'abc.def',
    })
    expect(parseTodoistPage({ results: [], next_cursor: null }).next).toBeUndefined()
  })
  it('survives garbage', () => {
    for (const g of [null, 'x', 5, {}, { results: 'no' }]) expect(parseTodoistPage(g)).toEqual({ tasks: [], next: undefined })
  })
})

describe('createTodoistSource', () => {
  it('lists due tasks with the bearer token, following the cursor', async () => {
    const { calls, fetcher } = recorder(
      res(200, { results: [{ id: '1', content: 'a' }], next_cursor: 'c1.x' }),
      res(200, { results: [{ id: '2', content: 'b' }], next_cursor: null }),
    )
    const tasks = await createTodoistSource('TOKEN', fetcher).listDue()
    expect(tasks.map((t) => t.id)).toEqual(['1', '2'])
    expect(calls[0].url).toBe('https://api.todoist.com/api/v1/tasks/filter?query=today%20%7C%20overdue&limit=200')
    expect(calls[0].init?.headers?.Authorization).toBe('Bearer TOKEN')
    expect(calls[1].url).toContain('&cursor=c1.x')
  })
  it('stops after a few pages', async () => {
    const page = res(200, { results: [], next_cursor: 'a.b' })
    const { calls, fetcher } = recorder(page, page, page, page, page)
    await createTodoistSource('t', fetcher).listDue()
    expect(calls.length).toBe(3)
  })
  it('adds a task due today and returns it', async () => {
    const { calls, fetcher } = recorder(res(200, { id: '9', content: 'Call mum', priority: 1, due: { date: '2026-03-02' } }))
    const t = await createTodoistSource('t', fetcher).add('Call mum')
    expect(t).toMatchObject({ id: '9', title: 'Call mum', dueDay: '2026-03-02' })
    expect(calls[0].init?.method).toBe('POST')
    expect(JSON.parse(calls[0].init!.body!)).toEqual({ content: 'Call mum', due_string: 'today' })
  })
  it('closes a task by id (204)', async () => {
    const { calls, fetcher } = recorder(res(204))
    await createTodoistSource('t', fetcher).complete('a/b')
    expect(calls[0].url).toBe('https://api.todoist.com/api/v1/tasks/a%2Fb/close')
    expect(calls[0].init?.method).toBe('POST')
  })
  it('classifies errors', async () => {
    const code = async (r: Parameters<typeof recorder>[0] | null) => {
      const { fetcher } = recorder(...(r ? [r] : []))
      return createTodoistSource('t', fetcher)
        .complete('1')
        .catch((e: TaskSourceError) => e.code)
    }
    expect(await code(res(401))).toBe('auth')
    expect(await code(res(403))).toBe('auth')
    expect(await code(res(500))).toBe('other')
    expect(await code(null)).toBe('network')
  })
})

describe('sortDue', () => {
  const t = (title: string, priority: SourceTask['priority'], dueDay?: string): SourceTask => ({ id: title, title, priority, dueDay })
  it('puts overdue first, then urgent, then alphabetical', () => {
    const list = [t('b', 1, '2026-03-02'), t('a', 4, '2026-03-02'), t('c', 1, '2026-03-01'), t('d', 1)]
    expect(sortDue(list, '2026-03-02').map((x) => x.title)).toEqual(['c', 'a', 'b', 'd'])
    expect(isOverdue(list[2], '2026-03-02')).toBe(true)
    expect(isOverdue(list[3], '2026-03-02')).toBe(false)
  })
})
