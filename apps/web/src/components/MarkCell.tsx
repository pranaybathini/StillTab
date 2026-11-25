import { Check, Minus, X } from '@phosphor-icons/react/dist/ssr'
import type { Mark } from '@/lib/competitors'

const TEXT: Record<Mark, string> = { yes: 'Yes', no: 'No', partly: 'Partly', paid: 'Paid plan' }

/** A yes/no/partly mark with a word beside it, so it never relies on colour alone. */
export function MarkCell({ mark }: { mark: Mark }) {
  const Icon = mark === 'yes' ? Check : mark === 'no' ? X : Minus
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm ${mark === 'yes' ? 'text-fg' : 'text-fg-subtle'}`}>
      <Icon size={15} weight="bold" className={mark === 'yes' ? 'text-accent' : ''} aria-hidden />
      {TEXT[mark]}
    </span>
  )
}
