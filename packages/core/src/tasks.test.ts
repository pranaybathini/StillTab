import { describe, expect, it } from 'vitest'
import * as tasks from './tasks'
import type { Task } from './types'

const base: Task[] = [{ id: 'a', title: 'A', done: false, createdAt: 1 }]

describe('tasks', () => {
  it('adds new tasks first', () => expect(tasks.add(base, 'B', 'b', 5).map((t) => t.id)).toEqual(['b', 'a']))
  it('toggle sets and clears completedAt', () => {
    const done = tasks.toggle(base, 'a', 9)
    expect(done[0]).toMatchObject({ done: true, completedAt: 9 })
    expect(tasks.toggle(done, 'a', 10)[0]).toMatchObject({ done: false, completedAt: undefined })
  })
  it('rename, remove and clearDone', () => {
    expect(tasks.rename(base, 'a', 'Z')[0].title).toBe('Z')
    expect(tasks.remove(base, 'a')).toEqual([])
    expect(tasks.clearDone([...base, { id: 'c', title: 'C', done: true, createdAt: 2 }])).toEqual(base)
  })
})
