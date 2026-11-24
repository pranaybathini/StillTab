import type { ReactNode } from 'react'

/** Heading + hint + body. Local on purpose: features do not import each other. */
export function Block({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-3 border-t border-line py-5 first:border-0 first:pt-1">
      <div>
        <h3 className="text-base font-semibold text-fg">{title}</h3>
        {hint && <p className="text-sm text-fg-subtle">{hint}</p>}
      </div>
      {children}
    </section>
  )
}
