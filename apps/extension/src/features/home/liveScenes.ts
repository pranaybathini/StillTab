/**
 * Animated backgrounds drawn on a canvas: no video files, no licences, a few kilobytes, fully offline.
 * Each scene is created once for a canvas size and returns a `draw(seconds)` that paints one frame.
 */
export type LiveSceneId = 'aurora' | 'stars' | 'waves'
export type Draw = (t: number) => void

const rand = (seed: number) => {
  let s = seed >>> 0
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
}

const aurora = (ctx: CanvasRenderingContext2D, w: number, h: number): Draw => {
  const bands = [
    { hue: 150, amp: 0.1, speed: 0.07, base: 0.34 },
    { hue: 175, amp: 0.13, speed: 0.05, base: 0.4 },
    { hue: 265, amp: 0.11, speed: 0.04, base: 0.3 },
  ]
  return (t) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#050a1c')
    sky.addColorStop(1, '#0d1b2e')
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'lighter'
    const step = Math.max(2, Math.round(w / 240))
    for (const b of bands)
      for (let x = 0; x < w; x += step) {
        const u = x / w
        const wave = Math.sin(u * 5 + t * b.speed * 6) * 0.5 + Math.sin(u * 11 - t * b.speed * 4) * 0.3
        const top = (b.base + wave * b.amp) * h
        const len = h * (0.28 + 0.1 * Math.sin(u * 7 + t * b.speed * 3))
        const g = ctx.createLinearGradient(0, top, 0, top + len)
        g.addColorStop(0, `hsla(${b.hue},85%,60%,0)`)
        g.addColorStop(0.25, `hsla(${b.hue},85%,60%,0.085)`)
        g.addColorStop(1, `hsla(${b.hue},85%,60%,0)`)
        ctx.fillStyle = g
        ctx.fillRect(x - step, top, step * 3, len)
      }
  }
}

const stars = (ctx: CanvasRenderingContext2D, w: number, h: number): Draw => {
  const r = rand(7)
  const field = Array.from({ length: Math.round((w * h) / 4500) }, () => ({
    x: r(),
    y: r(),
    size: 0.4 + r() * 1.4,
    phase: r() * 6.28,
    rate: 0.4 + r() * 1.2,
    depth: 0.3 + r() * 0.7,
  }))
  return (t) => {
    const sky = ctx.createRadialGradient(w * 0.5, h * 1.1, 0, w * 0.5, h * 1.1, h * 1.3)
    sky.addColorStop(0, '#1b2a4a')
    sky.addColorStop(1, '#04060f')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
    for (const s of field) {
      const x = (((s.x + t * 0.004 * s.depth) % 1) + 1) % 1
      ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.rate + s.phase))
      ctx.fillStyle = '#f4f1ff'
      ctx.beginPath()
      ctx.arc(x * w, s.y * h, s.size * s.depth, 0, 6.283)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    // One slow shooting star every ~14 s.
    const cycle = (t % 14) / 14
    if (cycle < 0.06) {
      const k = cycle / 0.06
      const x = w * (0.2 + 0.5 * ((Math.floor(t / 14) * 0.37) % 1)) + k * w * 0.18
      const y = h * 0.12 + k * h * 0.14
      const g = ctx.createLinearGradient(x, y, x - w * 0.08, y - h * 0.05)
      g.addColorStop(0, `rgba(255,255,255,${0.9 * (1 - k)})`)
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.strokeStyle = g
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x - w * 0.08, y - h * 0.05)
      ctx.stroke()
    }
  }
}

const waves = (ctx: CanvasRenderingContext2D, w: number, h: number): Draw => {
  const layers = [
    { color: 'rgba(22,86,98,0.55)', y: 0.62, amp: 0.035, f: 2.2, v: 0.25 },
    { color: 'rgba(30,118,126,0.5)', y: 0.7, amp: 0.04, f: 1.7, v: -0.2 },
    { color: 'rgba(60,150,150,0.45)', y: 0.79, amp: 0.045, f: 1.3, v: 0.16 },
    { color: 'rgba(9,40,56,0.9)', y: 0.88, amp: 0.035, f: 2.6, v: -0.28 },
  ]
  return (t) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#f2a97b')
    sky.addColorStop(0.45, '#9a6f8c')
    sky.addColorStop(1, '#27475f')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
    for (const l of layers) {
      ctx.fillStyle = l.color
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let x = 0; x <= w; x += Math.max(4, w / 160))
        ctx.lineTo(x, (l.y + Math.sin((x / w) * Math.PI * 2 * l.f + t * l.v * 4) * l.amp) * h)
      ctx.lineTo(w, h)
      ctx.fill()
    }
  }
}

const SCENES: Record<LiveSceneId, (ctx: CanvasRenderingContext2D, w: number, h: number) => Draw> = { aurora, stars, waves }

export const createScene = (id: LiveSceneId, ctx: CanvasRenderingContext2D, w: number, h: number): Draw => SCENES[id](ctx, w, h)
