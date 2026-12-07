/** Undo steps for things removed in quick succession, so each removal can still be taken back, newest first. */
export type UndoStep = { label: string; run: () => void }

export type UndoStack = {
  /** Adds a step; returns the newest step, the one an Undo button should offer. */
  push: (step: UndoStep) => UndoStep
  /** Runs the newest step and drops it; returns the step now on top, if any. */
  undo: () => UndoStep | undefined
  /** Forgets every step (the toast expired). */
  clear: () => void
  size: () => number
}

export const createUndoStack = (limit = 10): UndoStack => {
  let steps: UndoStep[] = []
  return {
    push: (step) => {
      steps = [...steps, step].slice(-limit)
      return step
    },
    undo: () => {
      const last = steps.at(-1)
      steps = steps.slice(0, -1)
      last?.run()
      return steps.at(-1)
    },
    clear: () => {
      steps = []
    },
    size: () => steps.length,
  }
}
