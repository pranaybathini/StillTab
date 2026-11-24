/** A user-picked plain background is stored as the background id `solid:#rrggbb` (no extra workspace field). */
const HEX = /^#([0-9a-f]{6})$/i
const PREFIX = 'solid:'

/** Accepts `#abc`, `abc`, `#aabbcc`; returns lower-case `#rrggbb` or null. */
export const normalizeHex = (input: string): string | null => {
  const t = input.trim().replace(/^#/, '')
  const full = /^[0-9a-f]{3}$/i.test(t) ? [...t].map((c) => c + c).join('') : t
  return HEX.test(`#${full}`) ? `#${full.toLowerCase()}` : null
}

export const solidId = (hex: string): string | null => {
  const n = normalizeHex(hex)
  return n ? PREFIX + n : null
}

export const parseSolidId = (id: string): string | null => (id.startsWith(PREFIX) ? normalizeHex(id.slice(PREFIX.length)) : null)

/** Text on the colour should be light on dark colours and dark on light ones (WCAG relative luminance). */
export const inkFor = (hex: string): 'light' | 'dark' => {
  const n = normalizeHex(hex)
  if (!n) return 'light'
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(n.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? 'dark' : 'light'
}

export type Hsv = { h: number; s: number; v: number }

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** Hue 0-360, saturation and value 0-1 -> lower-case `#rrggbb`. */
export const hsvToHex = ({ h, s, v }: Hsv): string => {
  const hh = ((h % 360) + 360) % 360
  const ss = clamp(s, 0, 1)
  const vv = clamp(v, 0, 1)
  const f = (n: number) => {
    const k = (n + hh / 60) % 6
    return vv - vv * ss * Math.max(0, Math.min(k, 4 - k, 1))
  }
  return (
    '#' +
    [f(5), f(3), f(1)]
      .map((c) =>
        Math.round(c * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

/** Any accepted hex form -> HSV, or null when invalid. Greys keep hue 0. */
export const hexToHsv = (hex: string): Hsv | null => {
  const n = normalizeHex(hex)
  if (!n) return null
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(n.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const d = max - Math.min(r, g, b)
  let h = 0
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h = (h * 60 + 360) % 360
  }
  return { h, s: max === 0 ? 0 : d / max, v: max }
}
