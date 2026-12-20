import { useState } from 'react'
import { hostOf } from '@stilltab/core'
import { cn } from '@stilltab/ui'
import { faviconUrl, isPlaceholderFavicon } from '@/shared/platform/favicon'

/** The browser's own cached icon for the page, or a letter tile when there is none (web build, unknown site). */
export function TabFavicon({ url, size = 16, onPlate }: { url: string; size?: number; onPlate?: boolean }) {
  const src = faviconUrl(url, 32)
  // Remembered per address, not reset in an effect: a cached icon can load before the effect runs.
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const failed = failedSrc === src
  if (!src || failed) {
    return (
      <span
        aria-hidden
        className={cn(
          'grid shrink-0 place-items-center rounded-[4px] font-medium uppercase',
          // The plate behind an icon is near white in both appearances, so its letter is always dark.
          onPlate ? 'text-base text-[#26231e]' : 'bg-surface-hover text-[10px] text-fg-muted',
        )}
        style={{ width: size, height: size }}
      >
        {hostOf(url).charAt(0)}
      </span>
    )
  }
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      draggable={false}
      className="shrink-0 rounded-[3px]"
      onLoad={async (e) => (await isPlaceholderFavicon(e.currentTarget, 32)) && setFailedSrc(src)}
      onError={() => setFailedSrc(src)}
    />
  )
}
