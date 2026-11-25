import { useEffect, useState } from 'react'
import { hostOf } from '@stilltab/core'
import { faviconUrl, isPlaceholderFavicon } from '@/shared/platform/favicon'

/** The browser's own cached icon for the page, or a letter tile when there is none (web build, unknown site). */
export function TabFavicon({ url, size = 16 }: { url: string; size?: number }) {
  const src = faviconUrl(url, 32)
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  if (!src || failed) {
    return (
      <span
        aria-hidden
        className="grid shrink-0 place-items-center rounded-[4px] bg-surface-hover text-[10px] font-medium uppercase text-fg-muted"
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
      onLoad={async (e) => (await isPlaceholderFavicon(e.currentTarget, 32)) && setFailed(true)}
      onError={() => setFailed(true)}
    />
  )
}
