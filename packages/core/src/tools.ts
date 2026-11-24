/** Small offline helpers behind the Converter and Password widgets. */

export type UnitKind = 'length' | 'weight' | 'temperature' | 'volume' | 'speed'

type Unit = { id: string; label: string; /** Factor to the kind's base unit (not used for temperature). */ to: number }

export const UNITS: Record<UnitKind, Unit[]> = {
  length: [
    { id: 'm', label: 'Metres', to: 1 },
    { id: 'km', label: 'Kilometres', to: 1000 },
    { id: 'cm', label: 'Centimetres', to: 0.01 },
    { id: 'mi', label: 'Miles', to: 1609.344 },
    { id: 'ft', label: 'Feet', to: 0.3048 },
    { id: 'in', label: 'Inches', to: 0.0254 },
  ],
  weight: [
    { id: 'kg', label: 'Kilograms', to: 1 },
    { id: 'g', label: 'Grams', to: 0.001 },
    { id: 'lb', label: 'Pounds', to: 0.45359237 },
    { id: 'oz', label: 'Ounces', to: 0.028349523125 },
  ],
  volume: [
    { id: 'l', label: 'Litres', to: 1 },
    { id: 'ml', label: 'Millilitres', to: 0.001 },
    { id: 'gal', label: 'US gallons', to: 3.785411784 },
    { id: 'cup', label: 'US cups', to: 0.2365882365 },
  ],
  speed: [
    { id: 'kmh', label: 'km/h', to: 1 },
    { id: 'mph', label: 'mph', to: 1.609344 },
    { id: 'ms', label: 'm/s', to: 3.6 },
    { id: 'kn', label: 'Knots', to: 1.852 },
  ],
  temperature: [
    { id: 'c', label: 'Celsius', to: 1 },
    { id: 'f', label: 'Fahrenheit', to: 1 },
    { id: 'k', label: 'Kelvin', to: 1 },
  ],
}

const toCelsius = (v: number, u: string) => (u === 'f' ? ((v - 32) * 5) / 9 : u === 'k' ? v - 273.15 : v)
const fromCelsius = (v: number, u: string) => (u === 'f' ? (v * 9) / 5 + 32 : u === 'k' ? v + 273.15 : v)

/** Converts `value` between two units of one kind; null for an unknown unit. */
export const convertUnit = (kind: UnitKind, value: number, from: string, to: string): number | null => {
  const list = UNITS[kind]
  const a = list.find((u) => u.id === from)
  const b = list.find((u) => u.id === to)
  if (!a || !b || !Number.isFinite(value)) return null
  if (kind === 'temperature') return fromCelsius(toCelsius(value, from), to)
  return (value * a.to) / b.to
}

/** Up to 6 significant digits, no trailing zeros. */
export const formatNumber = (n: number): string => (Number.isFinite(n) ? String(Number(n.toPrecision(6))) : '')

export type PasswordOptions = { length: number; upper: boolean; digits: boolean; symbols: boolean }

const LOWER = 'abcdefghijkmnopqrstuvwxyz'
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const DIGITS = '23456789'
const SYMBOLS = '!@#$%^&*-_=+?'

/** A random password; `random(n)` returns an integer in [0, n) (crypto-backed in the app). Each chosen class appears at least once. */
export const makePassword = (o: PasswordOptions, random: (n: number) => number): string => {
  const length = Math.max(8, Math.min(64, Math.round(o.length)))
  const classes = [LOWER, ...(o.upper ? [UPPER] : []), ...(o.digits ? [DIGITS] : []), ...(o.symbols ? [SYMBOLS] : [])]
  const all = classes.join('')
  const out = classes.map((c) => c[random(c.length)])
  while (out.length < length) out.push(all[random(all.length)])
  for (let i = out.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out.join('')
}
