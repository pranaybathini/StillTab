import { useEffect, useRef } from 'react'

export type Palette = { accent: string; accentFg: string; fg: string; muted: string; danger: string; ground: string; warn: string }

/** Colours read from the live theme, so a canvas game follows the user's accent and light or dark. */
export const readPalette = (): Palette => {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  return {
    accent: v('--st-accent', '#a9c98a'),
    accentFg: v('--st-accent-fg', '#10150c'),
    fg: v('--st-fg', '#f2f1ec'),
    muted: v('--st-fg-subtle', '#8d918a'),
    danger: v('--st-danger', '#e0685a'),
    ground: v('--st-surface-sunken', '#1b1f1c'),
    warn: '#e8a65a',
  }
}

type Options = {
  width: number
  height: number
  paused: boolean
  /** Advance the world by `dt` seconds (already capped, so a slow frame cannot teleport anything). */
  update: (dt: number) => void
  /** Paint the world. The context is already scaled so the world is `width` × `height` units. */
  draw: (ctx: CanvasRenderingContext2D, pal: Palette) => void
}

/**
 * A canvas animation loop that is safe to leave running: it stops when `paused`, when the tab is hidden and on unmount (the
 * frame, the observer and every listener are cancelled), draws crisply on high-density screens, and when the user prefers
 * reduced motion it still steps the game (the game IS the motion) but never adds effects of its own.
 */
export const useCanvasLoop = ({ width, height, paused, update, draw }: Options) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef({ update, draw })
  latest.current = { update, draw }

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    const pal = readPalette()
    let frame = 0
    let last = 0
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = el.clientWidth || width
      el.width = Math.round(w * dpr)
      el.height = Math.round((w * height * dpr) / width)
      ctx.setTransform(el.width / width, 0, 0, el.height / height, 0, 0)
      latest.current.draw(ctx, pal)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)

    const tick = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0
      last = t
      latest.current.update(dt)
      latest.current.draw(ctx, pal)
      frame = requestAnimationFrame(tick)
    }
    const run = () => {
      if (!frame && !paused && !document.hidden) {
        last = 0
        frame = requestAnimationFrame(tick)
      }
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }
    const onVisibility = () => (document.hidden ? stop() : run())
    document.addEventListener('visibilitychange', onVisibility)
    run()
    return () => {
      stop()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [paused, width, height])

  return canvas
}

/** Which keys are down right now, cleared on blur and unmount so nothing sticks. */
export const useKeys = (active: boolean) => {
  const down = useRef(new Set<string>())
  const pressed = useRef(new Set<string>())
  useEffect(() => {
    if (!active) return
    const GAME = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '])
    const onDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (GAME.has(e.key)) e.preventDefault()
      if (!down.current.has(k)) pressed.current.add(k)
      down.current.add(k)
    }
    const onUp = (e: KeyboardEvent) => down.current.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)
    const clear = () => down.current.clear()
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', clear)
      clear()
    }
  }, [active])
  return {
    held: (...keys: string[]) => keys.some((k) => down.current.has(k)),
    /** True once per key press (consumed on read). */
    tapped: (...keys: string[]) => keys.some((k) => pressed.current.delete(k)),
    clearTaps: () => pressed.current.clear(),
  }
}
