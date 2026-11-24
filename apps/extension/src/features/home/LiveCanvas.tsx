import { useEffect, useRef } from 'react'
import { useReducedMotion } from '@stilltab/ui'
import { createScene, type LiveSceneId } from './liveScenes'

/** Frame cap and render scale keep an animated background light on battery. */
const FRAME_MS = 1000 / 30
const SCALE = 0.6

/** Draws a live scene full-bleed; one still frame under reduced motion; paused while the tab is hidden. */
export function LiveCanvas({ scene }: { scene: LiveSceneId }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let draw = () => {}
    let raf = 0
    let last = 0
    const start = performance.now()

    const resize = () => {
      canvas.width = Math.max(320, Math.round(window.innerWidth * SCALE))
      canvas.height = Math.max(200, Math.round(window.innerHeight * SCALE))
      const frame = createScene(scene, ctx, canvas.width, canvas.height)
      draw = () => frame((performance.now() - start) / 1000 + 20)
      draw()
    }
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (now - last < FRAME_MS) return
      last = now
      draw()
    }
    const play = () => {
      cancelAnimationFrame(raf)
      if (!reduced && !document.hidden) raf = requestAnimationFrame(loop)
    }

    resize()
    play()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', play)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', play)
    }
  }, [scene, reduced])

  return <canvas ref={ref} className="absolute inset-0 size-full" />
}
