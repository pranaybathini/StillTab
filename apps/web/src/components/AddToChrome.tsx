import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr'
import { site } from '@/lib/site'

/** The one install call to action, used everywhere with the same label. On a photo it is white. */
export function AddToChrome({ size = 'md', onPhoto = false }: { size?: 'sm' | 'md'; onPhoto?: boolean }) {
  return (
    <a
      href={site.storeUrl}
      target="_blank"
      rel="noreferrer noopener"
      className={`inline-flex items-center gap-2 rounded-full font-medium whitespace-nowrap transition-[transform,background-color] duration-200 ease-calm hover:-translate-y-px active:translate-y-px ${onPhoto ? 'bg-white text-black hover:bg-white/90' : 'bg-fg text-bg hover:opacity-90'} ${size === 'sm' ? 'h-9 px-4 text-sm' : 'h-12 px-6 text-base'}`}
    >
      Add to Chrome
      <ArrowUpRight size={size === 'sm' ? 14 : 18} weight="bold" aria-hidden />
    </a>
  )
}
