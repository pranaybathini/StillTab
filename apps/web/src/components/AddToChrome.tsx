import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr'
import { site } from '@/lib/site'

/** The one install call to action, used everywhere with the same label. */
export function AddToChrome({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <a
      href={site.storeUrl}
      target="_blank"
      rel="noreferrer noopener"
      className={`inline-flex items-center gap-2 rounded-full bg-accent font-medium whitespace-nowrap text-accent-fg transition-transform duration-200 ease-calm hover:-translate-y-px active:translate-y-px ${size === 'sm' ? 'h-9 px-4 text-sm' : 'h-12 px-6 text-base'}`}
    >
      Add to Chrome
      <ArrowUpRight size={size === 'sm' ? 14 : 18} weight="bold" aria-hidden />
    </a>
  )
}
