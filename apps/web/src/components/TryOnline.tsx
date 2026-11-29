import { Play } from '@phosphor-icons/react/dist/ssr'

/**
 * Opens the real new tab, running in the browser at /try (the extension's own web build). A plain <a>, not
 * <Link>: /try is a static app outside the Next router.
 */
export function TryOnline({ size = 'md', onPhoto = false }: { size?: 'sm' | 'md'; onPhoto?: boolean }) {
  return (
    <a
      href="/try"
      className={`inline-flex items-center gap-2 rounded-full font-medium whitespace-nowrap backdrop-blur-md transition-[transform,background-color] duration-200 ease-calm hover:-translate-y-px active:translate-y-px ${onPhoto ? 'text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35)] hover:bg-white/10' : 'text-fg shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-surface-2'} ${size === 'sm' ? 'h-9 px-4 text-sm' : 'h-12 px-6 text-base'}`}
    >
      <Play size={size === 'sm' ? 14 : 16} weight="fill" aria-hidden />
      Try it online
    </a>
  )
}
