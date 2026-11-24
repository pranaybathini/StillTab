/**
 * Waits for a task but never forever and never by throwing: the result says
 * whether it finished, failed or timed out. Used at startup, where a hung or
 * rejected storage read must lead to a visible message rather than a blank page.
 */
export type Settled = { status: 'ok' } | { status: 'failed'; error: unknown } | { status: 'timeout' }

export const settle = (task: Promise<unknown>, ms: number): Promise<Settled> =>
  new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ status: 'timeout' }), ms)
    task.then(
      () => (clearTimeout(timer), resolve({ status: 'ok' })),
      (error: unknown) => (clearTimeout(timer), resolve({ status: 'failed', error })),
    )
  })
