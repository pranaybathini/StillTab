import { EARLY_ACCESS, PAID_PLANS } from '@stilltab/core'
import { cn } from '@stilltab/ui'

/** Marks a Pro feature. During early access it is open to everyone and says so. */
export function ProBadge({ className }: { className?: string }) {
  if (!PAID_PLANS) return null
  return (
    <span
      title={EARLY_ACCESS ? 'Pro: free for everyone during early access' : 'Pro'}
      className={cn(
        'inline-flex items-center rounded-full bg-accent/15 px-1.5 py-px text-[10px] leading-4 font-semibold tracking-wide text-accent uppercase',
        className,
      )}
    >
      Pro
    </span>
  )
}
