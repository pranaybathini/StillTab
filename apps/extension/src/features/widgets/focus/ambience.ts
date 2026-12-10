import { asset } from '@/shared/platform/asset'
import type { SoundId } from '@stilltab/core'

/**
 * Ambient soundscapes through the Web Audio API.
 *
 * Rain, river, ocean, fire and city are audio files shipped with the extension (`public/sounds/<id>.mp3`): CC0 recordings
 * (rain, river, ocean) and two generated ones (fire, city), all built by `scripts/build-media.mjs` into seamless loops
 * (the tail crossfaded into the head), so they work offline and nothing is fetched from the network. If a file cannot be loaded the synthesised scape
 * below plays instead. White noise is generated.
 */

type Scape = { stop: () => void }

let ctx: AudioContext | null = null
let master: GainNode | null = null
let current: { id: SoundId; scape: Scape } | null = null
const listeners = new Set<(id: SoundId | null) => void>()

const audio = () => {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
  }
  return { ctx, master: master! }
}

const noiseCache = new Map<string, AudioBuffer>()
const noiseBuffer = (c: AudioContext, colour: 'white' | 'pink' | 'brown') => {
  const key = colour
  const hit = noiseCache.get(key)
  if (hit) return hit
  const len = c.sampleRate * 6
  const buf = c.createBuffer(2, len, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0,
      last = 0
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1
      if (colour === 'white') d[i] = w * 0.5
      else if (colour === 'pink') {
        // Paul Kellet's refined pink-noise filter
        b0 = 0.99886 * b0 + w * 0.0555179
        b1 = 0.99332 * b1 + w * 0.0750759
        b2 = 0.969 * b2 + w * 0.153852
        b3 = 0.8665 * b3 + w * 0.3104856
        b4 = 0.55 * b4 + w * 0.5329522
        b5 = -0.7616 * b5 - w * 0.016898
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
        b6 = w * 0.115926
      } else {
        last = (last + 0.02 * w) / 1.02
        d[i] = last * 3.5
      }
    }
    // Crossfade the loop point so the seam is inaudible.
    const fade = Math.floor(c.sampleRate * 0.05)
    for (let i = 0; i < fade; i++) {
      const t = i / fade
      d[i] = d[i] * t + d[len - fade + i] * (1 - t)
    }
  }
  noiseCache.set(key, buf)
  return buf
}

const noise = (c: AudioContext, colour: 'white' | 'pink' | 'brown') => {
  const src = c.createBufferSource()
  src.buffer = noiseBuffer(c, colour)
  src.loop = true
  src.loopEnd = src.buffer.duration - 0.05
  // Start at a random offset so layers using the same buffer don't phase.
  src.start(0, Math.random() * 4)
  return src
}

const filter = (c: AudioContext, type: BiquadFilterType, freq: number, q = 0.7) => {
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  return f
}

const gain = (c: AudioContext, v: number) => {
  const g = c.createGain()
  g.gain.value = v
  return g
}

/** Slow oscillator that wobbles an AudioParam around its value. */
const lfo = (c: AudioContext, param: AudioParam, rate: number, depth: number) => {
  const o = c.createOscillator()
  o.frequency.value = rate
  const g = gain(c, depth)
  o.connect(g).connect(param)
  o.start()
  return o
}

const chain = (...nodes: AudioNode[]) => {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1])
  return nodes[nodes.length - 1]
}

/** Runs `fn` at random intervals until stopped. */
const every = (minMs: number, maxMs: number, fn: () => void) => {
  let alive = true
  const loop = () => {
    if (!alive) return
    fn()
    window.setTimeout(loop, minMs + Math.random() * (maxMs - minMs))
  }
  window.setTimeout(loop, Math.random() * maxMs)
  return () => {
    alive = false
  }
}

/** A short burst of filtered noise — a drop, a crackle, a tyre. */
const burst = (
  c: AudioContext,
  out: AudioNode,
  opts: { freq: number; q: number; level: number; attack: number; decay: number; type?: BiquadFilterType; pan?: number },
) => {
  const src = c.createBufferSource()
  src.buffer = noiseBuffer(c, 'white')
  const f = filter(c, opts.type ?? 'bandpass', opts.freq, opts.q)
  const g = gain(c, 0)
  const p = c.createStereoPanner()
  p.pan.value = opts.pan ?? Math.random() * 1.6 - 0.8
  const t = c.currentTime
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(opts.level, t + opts.attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + opts.attack + opts.decay)
  chain(src, f, g, p, out)
  src.start(t, Math.random() * 5)
  src.stop(t + opts.attack + opts.decay + 0.05)
}

const synth: Record<SoundId, (c: AudioContext, out: AudioNode) => Scape> = {
  white: (c, out) => {
    const n = noise(c, 'white')
    chain(n, filter(c, 'lowpass', 8000), gain(c, 0.32), out)
    return { stop: () => n.stop() }
  },

  rain: (c, out) => {
    const bed = noise(c, 'pink')
    chain(bed, filter(c, 'highpass', 500), filter(c, 'lowpass', 6500), gain(c, 0.55), out)
    const hiss = noise(c, 'white')
    const hissGain = gain(c, 0.05)
    chain(hiss, filter(c, 'bandpass', 5000, 0.4), hissGain, out)
    const swell = lfo(c, hissGain.gain, 0.07, 0.02)
    const drops = every(25, 140, () =>
      burst(c, out, {
        freq: 2500 + Math.random() * 4000,
        q: 4,
        level: 0.04 + Math.random() * 0.08,
        attack: 0.002,
        decay: 0.03 + Math.random() * 0.05,
      }),
    )
    return { stop: () => (bed.stop(), hiss.stop(), swell.stop(), drops()) }
  },

  river: (c, out) => {
    const a = noise(c, 'pink')
    const bandA = filter(c, 'bandpass', 900, 0.5)
    chain(a, bandA, gain(c, 0.7), out)
    const wobA = lfo(c, bandA.frequency, 0.23, 220)
    const b = noise(c, 'white')
    const bandB = filter(c, 'bandpass', 2600, 1.2)
    const gB = gain(c, 0.12)
    chain(b, bandB, gB, out)
    const wobB = lfo(c, bandB.frequency, 1.7, 600)
    const wobG = lfo(c, gB.gain, 0.9, 0.05)
    const bubbles = every(80, 400, () =>
      burst(c, out, { freq: 600 + Math.random() * 1400, q: 12, level: 0.05, attack: 0.004, decay: 0.06 }),
    )
    return { stop: () => (a.stop(), b.stop(), wobA.stop(), wobB.stop(), wobG.stop(), bubbles()) }
  },

  ocean: (c, out) => {
    // A swell every ~9 s: low rumble and bright wash rise and fall together.
    const rumble = noise(c, 'brown')
    const lp = filter(c, 'lowpass', 500)
    const gR = gain(c, 0.45)
    chain(rumble, lp, gR, out)
    const wash = noise(c, 'pink')
    const bp = filter(c, 'bandpass', 1400, 0.4)
    const gW = gain(c, 0.12)
    chain(wash, bp, gW, out)
    const rate = 0.11
    const l1 = lfo(c, lp.frequency, rate, 350)
    const l2 = lfo(c, gR.gain, rate, 0.25)
    const l3 = lfo(c, gW.gain, rate, 0.11)
    const l4 = lfo(c, bp.frequency, rate, 700)
    return { stop: () => [rumble, wash, l1, l2, l3, l4].forEach((n) => n.stop()) }
  },

  fire: (c, out) => {
    const roar = noise(c, 'brown')
    const lp = filter(c, 'lowpass', 280)
    const gR = gain(c, 0.55)
    chain(roar, lp, gR, out)
    const flick = lfo(c, gR.gain, 0.6, 0.12)
    const crackles = every(40, 260, () => {
      const big = Math.random() < 0.12
      burst(c, out, {
        freq: big ? 900 + Math.random() * 800 : 2500 + Math.random() * 4000,
        q: big ? 1.5 : 3,
        level: big ? 0.35 : 0.08 + Math.random() * 0.1,
        attack: 0.001,
        decay: big ? 0.07 : 0.012 + Math.random() * 0.02,
        type: big ? 'bandpass' : 'highpass',
      })
    })
    return { stop: () => (roar.stop(), flick.stop(), crackles()) }
  },

  city: (c, out) => {
    const hum = noise(c, 'brown')
    chain(hum, filter(c, 'lowpass', 220), gain(c, 0.5), out)
    const air = noise(c, 'pink')
    const gA = gain(c, 0.06)
    chain(air, filter(c, 'bandpass', 900, 0.3), gA, out)
    const drift = lfo(c, gA.gain, 0.05, 0.03)
    // Cars passing: a slow rise and fall of filtered noise, panned across.
    const cars = every(2500, 7000, () => {
      const src = c.createBufferSource()
      src.buffer = noiseBuffer(c, 'pink')
      const f = filter(c, 'bandpass', 500 + Math.random() * 500, 0.8)
      const g = gain(c, 0)
      const p = c.createStereoPanner()
      const t = c.currentTime
      const dur = 2.5 + Math.random() * 3
      const peak = 0.12 + Math.random() * 0.18
      const dir = Math.random() < 0.5 ? -1 : 1
      p.pan.setValueAtTime(-0.8 * dir, t)
      p.pan.linearRampToValueAtTime(0.8 * dir, t + dur)
      f.frequency.setValueAtTime(f.frequency.value * 1.2, t)
      f.frequency.linearRampToValueAtTime(f.frequency.value * 0.8, t + dur)
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(peak, t + dur * 0.5)
      g.gain.linearRampToValueAtTime(0, t + dur)
      chain(src, f, g, p, out)
      src.start(t, Math.random() * 5)
      src.stop(t + dur + 0.1)
    })
    // A distant horn, rarely.
    const horns = every(18000, 40000, () => {
      const t = c.currentTime
      const g = gain(c, 0)
      const f = filter(c, 'lowpass', 900)
      const p = c.createStereoPanner()
      p.pan.value = Math.random() * 1.4 - 0.7
      chain(g, f, p, out)
      ;[370, 466].forEach((hz) => {
        const o = c.createOscillator()
        o.type = 'sawtooth'
        o.frequency.value = hz
        o.connect(g)
        o.start(t)
        o.stop(t + 0.7)
      })
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.018, t + 0.05)
      g.gain.setValueAtTime(0.018, t + 0.5)
      g.gain.linearRampToValueAtTime(0, t + 0.68)
    })
    return { stop: () => (hum.stop(), air.stop(), drift.stop(), cars(), horns()) }
  },
}

const RECORDED: ReadonlySet<SoundId> = new Set(['rain', 'river', 'ocean', 'fire', 'city'])
const decoded = new Map<SoundId, Promise<AudioBuffer>>()
const loadRecording = (c: AudioContext, id: SoundId) => {
  let hit = decoded.get(id)
  if (!hit) {
    hit = fetch(asset(`sounds/${id}.mp3`))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => c.decodeAudioData(b))
    // A failed load is retried next time rather than cached.
    hit.catch(() => decoded.delete(id))
    decoded.set(id, hit)
  }
  return hit
}

/** A recorded loop; falls back to the synthesised scape if the file will not load. */
const recorded =
  (id: SoundId) =>
  (c: AudioContext, out: AudioNode): Scape => {
    let stopped = false
    let inner: Scape | null = null
    loadRecording(c, id).then(
      (buffer) => {
        if (stopped) return
        const src = c.createBufferSource()
        src.buffer = buffer
        src.loop = true
        src.connect(out)
        src.start()
        inner = { stop: () => (src.stop(), src.disconnect()) }
      },
      () => {
        if (!stopped) inner = synth[id](c, out)
      },
    )
    return {
      stop: () => {
        stopped = true
        inner?.stop()
      },
    }
  }

const builders: Record<SoundId, (c: AudioContext, out: AudioNode) => Scape> = Object.fromEntries(
  (Object.keys(synth) as SoundId[]).map((id) => [id, RECORDED.has(id) ? recorded(id) : synth[id]]),
) as Record<SoundId, (c: AudioContext, out: AudioNode) => Scape>

let volume = 0.6
const curve = (v: number) => v * v * 0.9 // perceptual-ish

export const ambience = {
  get current() {
    return current?.id ?? null
  },
  /** Must be called from a user gesture the first time (browser autoplay rules). */
  play(id: SoundId) {
    const { ctx: c, master: m } = audio()
    void c.resume()
    if (current?.id === id) return
    const previous = current
    const bus = gain(c, 0)
    bus.connect(m)
    const scape = builders[id](c, bus)
    const t = c.currentTime
    bus.gain.setValueAtTime(0, t)
    bus.gain.linearRampToValueAtTime(1, t + 1.2)
    m.gain.cancelScheduledValues(t)
    m.gain.setValueAtTime(m.gain.value, t)
    m.gain.linearRampToValueAtTime(curve(volume), t + 0.4)
    current = {
      id,
      scape: {
        stop: () => {
          bus.gain.cancelScheduledValues(c.currentTime)
          bus.gain.setValueAtTime(bus.gain.value, c.currentTime)
          bus.gain.linearRampToValueAtTime(0, c.currentTime + 0.8)
          window.setTimeout(() => (scape.stop(), bus.disconnect()), 900)
        },
      },
    }
    previous?.scape.stop()
    listeners.forEach((l) => l(id))
  },
  stop() {
    if (!current) return
    current.scape.stop()
    current = null
    listeners.forEach((l) => l(null))
  },
  setVolume(v: number) {
    volume = v
    if (ctx && master) master.gain.setTargetAtTime(curve(v), ctx.currentTime, 0.08)
  },
  subscribe(fn: (id: SoundId | null) => void) {
    listeners.add(fn)
    return () => void listeners.delete(fn)
  },
}
