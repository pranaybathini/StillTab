import type { Task } from './types'

export const add = (tasks: Task[], title: string, id: string, now: number): Task[] => [{ id, title, done: false, createdAt: now }, ...tasks]

export const toggle = (tasks: Task[], id: string, now: number): Task[] =>
  tasks.map((t) => (t.id === id ? { ...t, done: !t.done, completedAt: t.done ? undefined : now } : t))

export const rename = (tasks: Task[], id: string, title: string): Task[] => tasks.map((t) => (t.id === id ? { ...t, title } : t))

export const remove = (tasks: Task[], id: string): Task[] => tasks.filter((t) => t.id !== id)

export const clearDone = (tasks: Task[]): Task[] => tasks.filter((t) => !t.done)
