import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { photoUrl, soundUrl, videoUrl } from '@/data/backgrounds'
import { customBackground } from '@/shared/platform/storage'
import { customVideo } from '@/shared/platform/mediaStore'
import { cn, useReducedMotion } from '@stilltab/ui'
import { LiveCanvas } from './LiveCanvas'
import { useAudioLoop, useVideoSound } from './useBackgroundSound'
import { useBackground } from '@/state/selectors'
import { useDailyPhoto } from '@/state/dailyPhoto'
import { useWorkspace } from '@/state/store'

type Media = { still: string | null; clip: string | null }

/** The user's stored video, as object URLs. Reloads when it is replaced; revokes the URLs when done. */
function useCustomVideo(active: boolean): Media {
  const [media, setMedia] = useState<Media>({ still: null, clip: null })
  const [version, setVersion] = useState(0)
  useEffect(() => customVideo.subscribe(() => setVersion((v) => v + 1)), [])
  useEffect(() => {
    if (!active) return
    let urls: { video: string; poster: string | null } | null = null
    let stale = false
    customVideo
      .open()
      .then((u) => {
        urls = u
        if (stale) return
        setMedia(u ? { still: u.poster, clip: u.video } : { still: null, clip: null })
      })
      .catch(() => !stale && setMedia({ still: null, clip: null }))
    return () => {
      stale = true
      if (urls) {
        URL.revokeObjectURL(urls.video)
        if (urls.poster) URL.revokeObjectURL(urls.poster)
      }
    }
  }, [active, version])
  return active ? media : { still: null, clip: null }
}

/**
 * The full-bleed background. Paints the image's dominant tone immediately,
 * then fades the photograph (or a video's poster) in once decoded — never a flash of grey.
 * Video plays on a loop (silent unless the person turns sound on), pauses while the tab is hidden, and stays a still under reduced motion.
 */
export function Background() {
  const bg = useBackground()
  const readability = useWorkspace((s) => s.readability)
  const blur = useWorkspace((s) => s.blur)
  const reducedMotion = useReducedMotion()
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [playing, setPlaying] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null)
  const soundOn = useWorkspace((s) => s.backgroundSound)
  const attachVideo = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el
    setVideoEl(el)
  }, [])

  const ownPhoto = useSyncExternalStore(customBackground.subscribe, customBackground.get)
  const own = useCustomVideo(bg.kind === 'customVideo')
  const daily = useDailyPhoto(bg.kind === 'daily', true)
  const media: Media =
    bg.kind === 'photo'
      ? { still: photoUrl(bg), clip: null }
      : bg.kind === 'video'
        ? { still: videoUrl(bg).poster, clip: videoUrl(bg).video }
        : bg.kind === 'customVideo'
          ? own
          : bg.kind === 'custom'
            ? { still: ownPhoto, clip: null }
            : bg.kind === 'daily'
              ? { still: daily.url, clip: null }
              : { still: null, clip: null }
  const { still: src } = media
  const clip = reducedMotion ? null : media.clip

  useEffect(() => {
    setFailed(false)
    if (!src) return
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => setLoadedSrc(src)
    img.onerror = () => setFailed(true)
    img.src = src
  }, [src])

  useEffect(() => setPlaying(false), [clip])

  // A built-in clip has no audio track: its sound is a separate loop. Your own video brings its own.
  useAudioLoop(bg.kind === 'video' ? soundUrl(bg) : null, soundOn)
  useVideoSound(bg.kind === 'customVideo' ? videoEl : null, soundOn)

  // Save battery: no decoding while the tab is out of sight.
  useEffect(() => {
    const el = videoRef.current
    if (!clip || !el) return
    const sync = () => (document.hidden ? el.pause() : void el.play().catch(() => undefined))
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [clip])

  const shaded = bg.kind === 'photo' || bg.kind === 'video' || bg.kind === 'live'
  // A daily photo is unknown in advance and often bright, so it gets more shade than your own picture.
  const unshaded = bg.kind === 'daily' ? 0.42 : 0.28
  const overlay = bg.kind === 'paper' ? 0 : (shaded ? bg.overlay : unshaded) + readability
  const ready = !!src && loadedSrc === src && !failed
  // Scale up slightly while blurred so soft edges never show.
  const filterStyle = { filter: blur ? `blur(${blur}px)` : undefined, transform: `scale(${blur ? 1 + blur / 200 + 0.02 : 1})` }

  return (
    <div
      aria-hidden
      className="fixed inset-0 -z-10 overflow-hidden"
      style={{ backgroundColor: bg.tone, transition: 'background-color 600ms var(--st-ease)' }}
    >
      {src && (
        <img
          key={src}
          src={src}
          alt=""
          className={cn(
            'absolute inset-0 size-full object-cover transition-[opacity,transform] duration-[1200ms] ease-calm',
            ready ? 'opacity-100' : 'opacity-0',
          )}
          style={{
            ...filterStyle,
            transform: ready ? filterStyle.transform : `scale(${blur ? 1 + blur / 200 + 0.02 : 1.015})`,
            transitionProperty: 'opacity, transform, filter',
          }}
        />
      )}
      {bg.kind === 'live' && <LiveCanvas scene={bg.scene} />}
      {clip && (
        <video
          key={clip}
          ref={attachVideo}
          src={clip}
          muted
          loop
          autoPlay
          playsInline
          preload="auto"
          onPlaying={() => setPlaying(true)}
          className={cn(
            'absolute inset-0 size-full object-cover transition-opacity duration-[1200ms] ease-calm',
            playing ? 'opacity-100' : 'opacity-0',
          )}
          style={filterStyle}
        />
      )}
      {bg.kind !== 'paper' && (
        <>
          <div className="absolute inset-0 bg-[#0c0f0d]" style={{ opacity: overlay, transition: 'opacity 400ms var(--st-ease)' }} />
          {/* A low, soft shade so captions and the dock stay legible on bright skies. */}
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent" />
        </>
      )}
    </div>
  )
}
