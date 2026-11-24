import { timeline, type BreathPhase, type BreatheSound } from '@stilltab/core'

/**
 * Optional sound for guided breathing, synthesised with the Web Audio API
 * (no recordings, so nothing to license and it works offline).
 *
 * Two layers, both scheduled up front on the audio clock so they stay in step
 * with the breath even if the tab is throttled:
 *  - Tone: a warm, slowly shimmering chord. It swells and brightens and rises
 *    in pitch as you breathe in, holds while you hold, and settles back down as
 *    you breathe out. You can follow it with your eyes closed.
 *  - Bells: a soft bell as each in-breath and out-breath begins, and a gentle
 *    three-note chime to close the session.
 * Everything passes through a long reverb for a spacious, unhurried feel.
 */

export type BreathGuide = { stop: () => void }
type Options = { sound: Exclude<BreatheSound, 'off'>; volume: number; phases: BreathPhase[]; totalSeconds: number }

// A D major chord voiced openly: D3 A3 D4 F#4 and a faint A4 on top.
const CHORD = [
  { hz: 146.83, level: 0.5, type: 'sine' as const },
  { hz: 220.0, level: 0.4, type: 'sine' as const },
  { hz: 293.66, level: 0.3, type: 'triangle' as const },
  { hz: 369.99, level: 0.18, type: 'triangle' as const },
  { hz: 440.0, level: 0.09, type: 'sine' as const },
]
const GLIDE_CENTS = 180 // about a whole tone from empty lungs to full
const BELL_IN = 587.33 // D5
const BELL_OUT = 440 // A4
const CLOSING_CHIME = [587.33, 880, 1174.66] // D5 A5 D6
const FADE_IN = 1.4
const FADE_OUT = 1.8

let ctx: AudioContext | null = null
let reverb: AudioBuffer | null = null
const context = () => (ctx ??= new AudioContext())

/** A synthetic room: decaying, softened noise, different in each ear. */
const reverbImpulse = (c: AudioContext): AudioBuffer => {
  if (reverb) return reverb
  const seconds = 3.6
  const length = Math.floor(c.sampleRate * seconds)
  reverb = c.createBuffer(2, length, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = reverb.getChannelData(ch)
    let soft = 0
    for (let i = 0; i < length; i++) {
      soft += 0.3 * (Math.random() * 2 - 1 - soft) // rolls off the harsh highs
      data[i] = soft * Math.pow(1 - i / length, 3)
    }
  }
  return reverb
}

const CURVE_POINTS = 48
/** An eased (cosine) path from `a` to `b`, so changes start and end gently. */
const eased = (a: number, b: number): Float32Array =>
  Float32Array.from({ length: CURVE_POINTS }, (_, i) => a + (b - a) * (0.5 - 0.5 * Math.cos((Math.PI * i) / (CURVE_POINTS - 1))))

export const startBreathGuide = ({ sound, volume, phases, totalSeconds }: Options): BreathGuide => {
  const c = context()
  void c.resume()
  const t0 = c.currentTime + 0.15
  const end = t0 + totalSeconds
  const sources: OscillatorNode[] = []
  const nodes: AudioNode[] = []

  const master = c.createGain()
  master.gain.value = Math.pow(Math.max(0, Math.min(1, volume)), 1.6) * 0.7
  master.connect(c.destination)

  const room = c.createConvolver()
  room.buffer = reverbImpulse(c)
  const wet = c.createGain()
  wet.gain.value = 0.55
  room.connect(wet).connect(master)
  nodes.push(master, room, wet)

  /** Where a layer's sound goes: straight out, and into the room. */
  const bus = (dry: number): GainNode => {
    const g = c.createGain()
    const direct = c.createGain()
    direct.gain.value = dry
    g.connect(direct).connect(master)
    g.connect(room)
    nodes.push(g, direct)
    return g
  }

  const oscillator = (type: OscillatorType, hz: number, cents: number): OscillatorNode => {
    const o = c.createOscillator()
    o.type = type
    o.frequency.value = hz
    o.detune.value = cents
    sources.push(o)
    return o
  }

  const segments = timeline(phases, totalSeconds)

  if (sound === 'tone' || sound === 'both') {
    const pad = bus(0.8)
    const level = c.createGain() // follows the breath
    const tone = c.createBiquadFilter() // opens as you breathe in
    tone.type = 'lowpass'
    tone.Q.value = 0.4
    level.connect(tone).connect(pad)
    nodes.push(level, tone)

    // Fade the whole pad in at the start and out at the end of the session.
    pad.gain.setValueAtTime(0, t0)
    pad.gain.linearRampToValueAtTime(1, t0 + FADE_IN)
    pad.gain.setValueAtTime(1, Math.max(t0 + FADE_IN, end - FADE_OUT))
    pad.gain.linearRampToValueAtTime(0, end)

    const detunes: AudioParam[] = []
    CHORD.forEach(({ hz, level: amp, type }, n) => {
      // Two slightly detuned copies per note: a slow, shimmering chorus.
      for (const spread of [-5, 5]) {
        const note = c.createGain()
        note.gain.value = amp * 0.5
        const o = oscillator(type, hz, spread)
        o.connect(note).connect(level)
        o.start(t0 + n * 0.04)
        o.stop(end + 0.2)
        detunes.push(o.detune)
        nodes.push(note)
      }
    })

    // Starting values: empty lungs.
    const first = segments[0]
    level.gain.setValueAtTime(0.18 + 0.82 * first.from, t0)
    tone.frequency.setValueAtTime(450 + 1900 * first.from, t0)
    CHORD.forEach((_, n) => [0, 1].forEach((k) => detunes[n * 2 + k].setValueAtTime((k ? 5 : -5) + GLIDE_CENTS * first.from, t0)))

    for (const s of segments) {
      if (s.from === s.to) continue // holds stay where the last breath left them
      const at = t0 + s.start + 0.0005
      const duration = s.end - s.start
      level.gain.setValueCurveAtTime(eased(0.18 + 0.82 * s.from, 0.18 + 0.82 * s.to), at, duration)
      tone.frequency.setValueCurveAtTime(eased(450 + 1900 * s.from, 450 + 1900 * s.to), at, duration)
      CHORD.forEach((_, n) =>
        [0, 1].forEach((k) => {
          const base = k ? 5 : -5
          detunes[n * 2 + k].setValueCurveAtTime(eased(base + GLIDE_CENTS * s.from, base + GLIDE_CENTS * s.to), at, duration)
        }),
      )
    }
  }

  if (sound === 'bells' || sound === 'both') {
    const bells = bus(0.7)
    nodes.push(bells)
    // Inharmonic partials with different decay times give a struck-bell sound.
    const PARTIALS = [
      { ratio: 1, amp: 1, decay: 4.2 },
      { ratio: 2.0, amp: 0.34, decay: 2.6 },
      { ratio: 2.76, amp: 0.2, decay: 1.7 },
      { ratio: 5.4, amp: 0.07, decay: 0.9 },
    ]
    const strike = (hz: number, when: number, strength: number) => {
      for (const { ratio, amp, decay } of PARTIALS) {
        const o = oscillator('sine', hz * ratio, 0)
        const g = c.createGain()
        g.gain.setValueAtTime(0, when)
        g.gain.linearRampToValueAtTime(strength * amp * 0.5, when + 0.012)
        g.gain.exponentialRampToValueAtTime(0.0001, when + decay)
        o.connect(g).connect(bells)
        o.start(when)
        o.stop(when + decay + 0.1)
        nodes.push(g)
      }
    }
    for (const s of segments) {
      if (s.start >= totalSeconds - 1) break // the closing chime covers the end
      if (s.phase.kind === 'in') strike(BELL_IN, t0 + s.start, 0.8)
      if (s.phase.kind === 'out') strike(BELL_OUT, t0 + s.start, 0.7)
    }
    CLOSING_CHIME.forEach((hz, i) => strike(hz, end - 0.6 + i * 0.32, 0.55))
  }

  // Natural end: everything stops itself; just tidy the nodes once the tail has rung out.
  const cleanup = window.setTimeout(() => nodes.forEach((n) => n.disconnect()), (totalSeconds + 8) * 1000)

  return {
    stop: () => {
      window.clearTimeout(cleanup)
      const now = c.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(master.gain.value, now)
      master.gain.linearRampToValueAtTime(0, now + 0.4)
      for (const o of sources) {
        try {
          o.stop(now + 0.45)
        } catch {
          /* already stopped */
        }
      }
      window.setTimeout(() => nodes.forEach((n) => n.disconnect()), 700)
    },
  }
}
