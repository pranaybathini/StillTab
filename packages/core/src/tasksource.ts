/**
 * The seam between the Tasks-app widget and any task service. Each service (Todoist now; Google Tasks,
 * Microsoft To Do or Trello later) is one adapter implementing `TaskSource`; the widget never knows which.
 */

export type SourceTask = {
  id: string
  title: string
  /** Local calendar day it is due, YYYY-MM-DD. Undefined: no date. */
  dueDay?: string
  /** 1 (low) to 4 (urgent), whatever the service calls it. */
  priority: 1 | 2 | 3 | 4
}

export type TaskSourceErrorCode = 'auth' | 'network' | 'other'

/** Adapters throw this so the widget can show a clear message without parsing service-specific errors. */
export class TaskSourceError extends Error {
  constructor(
    readonly code: TaskSourceErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'TaskSourceError'
  }
}

export interface TaskSource {
  /** Tasks due today or overdue, not completed. */
  listDue(): Promise<SourceTask[]>
  /** Creates a task due today. */
  add(title: string): Promise<SourceTask>
  complete(id: string): Promise<void>
}

/** Overdue first, then most urgent, then by title. `today` is YYYY-MM-DD. */
export const sortDue = (tasks: SourceTask[], today: string): SourceTask[] => {
  const overdue = (t: SourceTask) => (t.dueDay !== undefined && t.dueDay < today ? 0 : 1)
  return [...tasks].sort((a, b) => overdue(a) - overdue(b) || b.priority - a.priority || a.title.localeCompare(b.title))
}

export const isOverdue = (t: SourceTask, today: string): boolean => t.dueDay !== undefined && t.dueDay < today
