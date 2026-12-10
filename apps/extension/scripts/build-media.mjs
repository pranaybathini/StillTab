/* global console, process, fetch, URL, Buffer */
/**
 * Rebuilds the bundled focus sounds (and the sound of the creek video) from their CC0 / original sources. The two video
 * backgrounds are Mixkit clips (Stock Video Free License), re-encoded to 2560x1440 by hand and not rebuilt here.
 *
 *   node apps/extension/scripts/build-media.mjs            (needs ffmpeg on PATH and network access)
 *
 * Sources (all CC0 1.0, dedicated to the public domain; Wikimedia Commons file pages carry the licence):
 *   rain          freesound.org/people/kvgarlic/sounds/349454, Commons "Light Rain Distant Thunder July 5th 2016.wav"
 *   river         freesound.org/people/jackthemurray/sounds/433589, Commons "433589 jackthemurray stream-river-water-up-close.wav"
 *   ocean         Commons "Santa Rosa Island Waves.webm" by Blervis (first ~40 MB downloaded; only its audio is used)
 *   forest        Commons "Réveil des oiseaux" by Joseph Sardin (lasonotheque.org), a morning bird chorus
 *   fire, city    generated here from noise (original work, no recordings)
 * Source files are cached in a temporary folder and are not committed. See THIRD_PARTY_NOTICES.md.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url))
const SOUNDS = join(PUBLIC, 'sounds')
const VIDEO = join(PUBLIC, 'backgrounds/video')
const WORK = process.env.STILLTAB_MEDIA_CACHE ?? mkdtempSync(join(tmpdir(), 'stilltab-media-'))
mkdirSync(WORK, { recursive: true })
const UA = 'stilltab-media-build/1.0 (open-source build script)'
const COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/'
mkdirSync(SOUNDS, { recursive: true })
mkdirSync(VIDEO, { recursive: true })

const ff = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' })

async function download(path, name, bytes) {
  const out = join(WORK, name)
  if (existsSync(out)) return out
  const res = await fetch(COMMONS + path, { headers: { 'User-Agent': UA, ...(bytes ? { Range: `bytes=0-${bytes}` } : {}) } })
  if (!res.ok && res.status !== 206) throw new Error(`${path}: HTTP ${res.status}`)
  writeFileSync(out, Buffer.from(await res.arrayBuffer()))
  return out
}

/** A seamless loop: the tail (`fade` s past the loop end) is crossfaded into the head. loudness: integrated LUFS target. */
function audioLoop(input, out, { start, length, fade, lufs, lowpass }) {
  const f = [
    `[0:a]atrim=start=${start}:end=${start + length + fade},asetpts=PTS-STARTPTS,asplit[a][b]`,
    `[a]atrim=end=${length},asetpts=PTS-STARTPTS[head]`,
    `[b]atrim=start=${length},asetpts=PTS-STARTPTS[tail]`,
    `[tail][head]acrossfade=d=${fade}:c1=tri:c2=tri`,
  ].join(';')
  const post = [lowpass ? `lowpass=f=${lowpass}` : null, `loudnorm=I=${lufs}:TP=-2:LRA=7`].filter(Boolean).join(',')
  ff(
    '-i',
    input,
    '-filter_complex',
    `${f}[o];[o]${post},aformat=sample_rates=44100:channel_layouts=stereo`,
    '-c:a',
    'libmp3lame',
    '-b:a',
    '96k',
    out,
  )
}

// ---- Synthesised sounds (original) -------------------------------------------------------------------------------------
const SR = 44100
function rng(seed) {
  let s = seed >>> 0
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
}
const lowpass = (x, hz) => {
  const a = 1 - Math.exp((-2 * Math.PI * hz) / SR)
  let y = 0
  return x.map((v) => (y += a * (v - y)))
}
const highpass = (x, hz) => {
  const lp = lowpass(x, hz)
  return x.map((v, i) => v - lp[i])
}
const noise = (n, r) => Float32Array.from({ length: n }, () => r() * 2 - 1)
const normalize = (x, peak) => {
  let m = 0
  for (const v of x) m = Math.max(m, Math.abs(v))
  return x.map((v) => (v / m) * peak)
}

function writeWav(path, channels) {
  const n = channels[0].length
  const buf = Buffer.alloc(44 + n * channels.length * 2)
  buf.write('RIFF', 0)
  buf.writeUInt32LE(36 + n * channels.length * 2, 4)
  buf.write('WAVEfmt ', 8)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(channels.length, 22)
  buf.writeUInt32LE(SR, 24)
  buf.writeUInt32LE(SR * channels.length * 2, 28)
  buf.writeUInt16LE(channels.length * 2, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(n * channels.length * 2, 40)
  let o = 44
  for (let i = 0; i < n; i++)
    for (const c of channels) {
      buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(c[i] * 32767))), o)
      o += 2
    }
  writeFileSync(path, buf)
}

/** Embers and crackle: a soft low roar with a slow flicker, plus random pops of filtered noise. */
function fireChannel(seconds, seed) {
  const r = rng(seed)
  const n = SR * seconds
  const roar = lowpass(lowpass(noise(n, r), 400), 400).map((v, i) => v * (0.6 + 0.4 * Math.sin((i / SR) * 2 * Math.PI * 0.35 + seed)))
  const pops = new Float32Array(n)
  for (let t = 0; t < n;) {
    t += Math.floor(-Math.log(1 - r()) * SR * 0.09)
    const len = Math.floor(SR * (0.002 + r() * 0.03))
    const amp = Math.pow(r(), 2.2) * (r() < 0.05 ? 1.6 : 0.8)
    const hp = 1500 + r() * 4000
    const burst = highpass(noise(len, r), hp)
    for (let i = 0; i < len && t + i < n; i++) pops[t + i] += burst[i] * amp * Math.exp((-6 * i) / len)
  }
  return normalize(
    Float32Array.from({ length: n }, (_, i) => roar[i] * 1.8 + pops[i] * 0.9),
    0.9,
  )
}

/** A distant city: low traffic rumble, a band of air noise, and cars passing now and then. */
function cityChannel(seconds, seed) {
  const r = rng(seed)
  const n = SR * seconds
  const rumble = lowpass(lowpass(noise(n, r), 140), 140)
  const air = lowpass(highpass(noise(n, r), 500), 2500)
  const cars = new Float32Array(n)
  for (let t = SR * 2; t < n - SR * 6; t += Math.floor(SR * (5 + r() * 9))) {
    const dur = Math.floor(SR * (3 + r() * 2.5))
    const band = lowpass(highpass(noise(dur, r), 200 + r() * 200), 900 + r() * 700)
    for (let i = 0; i < dur; i++) cars[t + i] += band[i] * Math.pow(Math.sin((Math.PI * i) / dur), 2) * 2.2
  }
  return normalize(
    Float32Array.from({ length: n }, (_, i) => rumble[i] * 9 + air[i] * 0.9 + cars[i]),
    0.9,
  )
}

function synth(name, make, seconds, fade, lufs) {
  const wav = join(WORK, `${name}-raw.wav`)
  const len = seconds + fade
  writeWav(wav, [make(len, 11), make(len, 23)])
  audioLoop(wav, join(SOUNDS, `${name}.mp3`), { start: 0, length: seconds, fade, lufs })
}

// ---- Build -------------------------------------------------------------------------------------------------------------
console.log('Synthesising fire and city...')
synth('fire', fireChannel, 20, 2, -26)
synth('city', cityChannel, 58, 3, -20)

console.log('Downloading CC0 sources...')
const rain = await download('b/b6/Light_Rain_Distant_Thunder_July_5th_2016.wav', 'rain.wav')
const river = await download('5/54/433589_jackthemurray_stream-river-water-up-close.wav', 'river.wav')
const waves = await download('1/19/Santa_Rosa_Island_Waves.webm', 'waves.webm', 40_000_000)
const birds = await download('3/33/R%C3%A9veil_des_oiseaux.ogg', 'birds.ogg')

console.log('Building loops...')
audioLoop(rain, join(SOUNDS, 'rain.mp3'), { start: 10, length: 58, fade: 4, lufs: -20 })
audioLoop(river, join(SOUNDS, 'river.mp3'), { start: 2, length: 60, fade: 4, lufs: -20 })
audioLoop(waves, join(SOUNDS, 'ocean.mp3'), { start: 0, length: 40, fade: 4, lufs: -20 })
audioLoop(birds, join(VIDEO, 'misty-forest.mp3'), { start: 20, length: 57, fade: 4, lufs: -22 })
console.log('Done. Sources were cached in', WORK)
process.exit(0)
