import { useSyncExternalStore } from 'react'

/**
 * Optional game sounds, made with the browser's own audio (no files, works offline). Off until the player turns it on;
 * the choice is remembered. Nothing plays until the player has interacted, as browsers require.
 */
const KEY = 'stilltab:arcade-sound'

const read = (): boolean => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

let enabled = read()
let ctx: AudioContext | null = null
const listeners = new Set<() => void>()

export const soundOn = () => enabled
export const setSound = (on: boolean) => {
  enabled = on
  try {
    localStorage.setItem(KEY, on ? '1' : '0')
  } catch {
    /* the choice just will not be remembered */
  }
  if (on) sfx('tick')
  listeners.forEach((l) => l())
}
export const useSound = (): boolean =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    soundOn,
    () => false,
  )

const audio = (): AudioContext | null => {
  if (ctx) return ctx
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  try {
    ctx = new Ctor()
  } catch {
    return null
  }
  return ctx
}

const tone = (
  freq: number,
  dur: number,
  { type = 'sine', vol = 0.07, at = 0, to }: { type?: OscillatorType; vol?: number; at?: number; to?: number } = {},
) => {
  const a = audio()
  if (!a) return
  if (a.state === 'suspended') void a.resume()
  const t0 = a.currentTime + at
  const osc = a.createOscillator()
  const gain = a.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur)
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain).connect(a.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

export type Sfx = 'tick' | 'start' | 'win' | 'lose' | 'best' | 'hit' | 'good' | 'bad' | 'go'

/** A pitch for the pads of Echo and similar: index 0 to 5. */
export const PAD_PITCH = [262, 330, 392, 494, 587, 698]

export const sfx = (kind: Sfx) => {
  if (!enabled) return
  switch (kind) {
    case 'tick':
      return tone(660, 0.07)
    case 'start':
      return (tone(392, 0.09), tone(587, 0.14, { at: 0.09 }))
    case 'win':
      return [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, { at: i * 0.1, type: 'triangle' }))
    case 'lose':
      return (tone(330, 0.2, { type: 'triangle' }), tone(247, 0.32, { at: 0.18, type: 'triangle' }))
    case 'best':
      return [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.14, { at: i * 0.07, type: 'triangle' }))
    case 'hit':
      return tone(180, 0.12, { type: 'square', vol: 0.05, to: 90 })
    case 'good':
      return tone(740, 0.1, { type: 'triangle' })
    case 'bad':
      return tone(150, 0.22, { type: 'sawtooth', vol: 0.05, to: 100 })
    case 'go':
      return tone(880, 0.12, { type: 'triangle' })
  }
}

export const padTone = (i: number) => {
  if (enabled) tone(PAD_PITCH[i % PAD_PITCH.length], 0.28, { type: 'triangle' })
}
