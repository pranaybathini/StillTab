/**
 * Quick answers for the palette: arithmetic and unit conversion. A small recursive-descent parser;
 * there is no eval and no Function, so input can never run as code.
 */

type Tok = { t: 'num'; v: number } | { t: 'op'; v: string } | { t: 'id'; v: string }

const tokenize = (s: string): Tok[] | null => {
  const out: Tok[] = []
  const re = /\s*(?:(\d+(?:[.,]\d+)*(?:\.\d+)?|\.\d+)(e[+-]?\d+)?|([a-z_]+)|([-+*/^%()×÷]))/iy
  let pos = 0
  while (pos < s.length) {
    re.lastIndex = pos
    const m = re.exec(s)
    if (!m) return /^\s*$/.test(s.slice(pos)) ? out : null
    pos = re.lastIndex
    if (m[1] !== undefined) {
      const n = Number(m[1].replace(/,(?=\d{3}\b)/g, '').replace(',', '.') + (m[2] ?? ''))
      if (!Number.isFinite(n)) return null
      out.push({ t: 'num', v: n })
    } else if (m[3] !== undefined) out.push({ t: 'id', v: m[3].toLowerCase() })
    else out.push({ t: 'op', v: m[4] === '×' ? '*' : m[4] === '÷' ? '/' : m[4] })
  }
  return out
}

const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E, tau: Math.PI * 2 }
const FUNCS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  ln: Math.log,
  log: Math.log10,
  log2: Math.log2,
  exp: Math.exp,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
}

/** Evaluates an arithmetic expression; null if it is not one, or the result is not a finite number. */
export const evaluate = (input: string): number | null => {
  const toks = tokenize(input.replace(/\bx\b(?=\s*\d)/gi, '*'))
  if (!toks || toks.length === 0) return null
  let i = 0
  const peek = () => toks[i]
  const isOp = (v: string) => peek()?.t === 'op' && (peek() as { v: string }).v === v
  let depth = 0

  const primary = (): number | null => {
    const tk = toks[i++]
    if (!tk) return null
    if (tk.t === 'num') return tk.v
    if (tk.t === 'id') {
      if (tk.v in CONSTS) return CONSTS[tk.v]
      const fn = FUNCS[tk.v]
      if (!fn || !isOp('(')) return null
      i++
      if (++depth > 20) return null
      const arg = sum()
      depth--
      if (arg === null || !isOp(')')) return null
      i++
      return fn(arg)
    }
    if (tk.v === '(') {
      if (++depth > 20) return null
      const v = sum()
      depth--
      if (v === null || !isOp(')')) return null
      i++
      return v
    }
    return null
  }
  const unary = (): number | null => {
    if (isOp('-')) {
      i++
      const v = unary()
      return v === null ? null : -v
    }
    if (isOp('+')) {
      i++
      return unary()
    }
    return power()
  }
  const power = (): number | null => {
    const base = primary()
    if (base === null) return null
    if (isOp('^')) {
      i++
      const exp = unary() // right-associative
      return exp === null ? null : Math.pow(base, exp)
    }
    return postfix(base)
  }
  const postfix = (v: number): number | null => {
    // "50%" alone is 0.5; "10 % 3" (a number follows) is the remainder, handled in product().
    if (
      isOp('%') &&
      (i + 1 >= toks.length || (toks[i + 1].t === 'op' && ['+', '-', ')', '*', '/'].includes((toks[i + 1] as { v: string }).v)))
    ) {
      i++
      return v / 100
    }
    return v
  }
  const product = (): number | null => {
    let v = unary()
    while (v !== null && (isOp('*') || isOp('/') || isOp('%'))) {
      const op = (toks[i++] as { v: string }).v
      const r = unary()
      if (r === null) return null
      v = op === '*' ? v * r : op === '/' ? v / r : v % r
    }
    return v
  }
  const sum = (): number | null => {
    let v = product()
    while (v !== null && (isOp('+') || isOp('-'))) {
      const op = (toks[i++] as { v: string }).v
      const r = product()
      if (r === null) return null
      v = op === '+' ? v + r : v - r
    }
    return v
  }

  const result = sum()
  if (result === null || i !== toks.length || !Number.isFinite(result)) return null
  return result
}

type Dim = 'length' | 'mass' | 'volume' | 'time' | 'data' | 'speed' | 'temp'
type Unit = { dim: Dim; f: number; name: string }

const U = (dim: Dim, f: number, name: string, ...aliases: string[]): [string[], Unit] => [[name, ...aliases], { dim, f, name }]
const UNIT_TABLE: [string[], Unit][] = [
  U('length', 1, 'm', 'meter', 'meters', 'metre', 'metres'),
  U('length', 1000, 'km', 'kilometer', 'kilometers', 'kilometre', 'kilometres'),
  U('length', 0.01, 'cm', 'centimeter', 'centimeters'),
  U('length', 0.001, 'mm', 'millimeter', 'millimeters'),
  U('length', 1609.344, 'mi', 'mile', 'miles'),
  U('length', 0.3048, 'ft', 'foot', 'feet'),
  U('length', 0.0254, 'in', 'inch', 'inches'),
  U('length', 0.9144, 'yd', 'yard', 'yards'),
  U('mass', 1, 'g', 'gram', 'grams'),
  U('mass', 1000, 'kg', 'kilogram', 'kilograms', 'kilo', 'kilos'),
  U('mass', 0.001, 'mg', 'milligram', 'milligrams'),
  U('mass', 453.59237, 'lb', 'lbs', 'pound', 'pounds'),
  U('mass', 28.349523125, 'oz', 'ounce', 'ounces'),
  U('volume', 1, 'l', 'liter', 'liters', 'litre', 'litres'),
  U('volume', 0.001, 'ml', 'milliliter', 'milliliters'),
  U('volume', 3.785411784, 'gal', 'gallon', 'gallons'),
  U('volume', 0.2365882365, 'cup', 'cups'),
  U('time', 1, 's', 'sec', 'second', 'seconds'),
  U('time', 60, 'min', 'minute', 'minutes'),
  U('time', 3600, 'h', 'hr', 'hour', 'hours'),
  U('time', 86_400, 'day', 'days', 'd'),
  U('time', 604_800, 'week', 'weeks'),
  U('data', 1, 'b', 'byte', 'bytes'),
  U('data', 1024, 'kb', 'kib'),
  U('data', 1024 ** 2, 'mb', 'mib'),
  U('data', 1024 ** 3, 'gb', 'gib'),
  U('data', 1024 ** 4, 'tb', 'tib'),
  U('speed', 1, 'm/s', 'mps'),
  U('speed', 1 / 3.6, 'km/h', 'kph', 'kmh'),
  U('speed', 0.44704, 'mph'),
  U('temp', 1, 'c', 'celsius', '°c'),
  U('temp', 1, 'f', 'fahrenheit', '°f'),
  U('temp', 1, 'k', 'kelvin'),
]
const UNITS = new Map<string, Unit>(UNIT_TABLE.flatMap(([keys, u]) => keys.map((k) => [k, u] as const)))

const toTemp = (v: number, from: string, to: string): number => {
  const c = from === 'c' ? v : from === 'f' ? ((v - 32) * 5) / 9 : v - 273.15
  return to === 'c' ? c : to === 'f' ? (c * 9) / 5 + 32 : c + 273.15
}

export type Answer = { value: number; text: string; detail: string }

/** Up to 6 significant digits, no trailing zeros, plain digits for sane sizes. */
export const formatNumber = (n: number): string => {
  if (Object.is(n, -0)) return '0'
  const a = Math.abs(n)
  if (a !== 0 && (a >= 1e15 || a < 1e-6)) return n.toExponential(4).replace(/\.?0+e/, 'e')
  const s = Number(n.toPrecision(10)).toString()
  if (s.length > 12 || a < 1) return String(Number(n.toPrecision(6)))
  const [int, frac] = s.split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return frac ? `${grouped}.${frac.slice(0, 6)}` : grouped
}

const unitKey = (s: string): string =>
  s
    .trim()
    .toLowerCase()
    .replace(/^degrees?\s+/, '°')

/** `5 km to mi`, `72 f in c`, `2 hours to min`. */
const convert = (input: string): Answer | null => {
  const m = /^\s*(-?[\d.,]+)\s*([a-z°/]+(?:\s+[a-z]+)?)\s+(?:to|in|into|as)\s+([a-z°/]+)\s*$/i.exec(input)
  if (!m) return null
  const value = Number(m[1].replace(/,(?=\d{3}\b)/g, ''))
  const from = UNITS.get(unitKey(m[2]))
  const to = UNITS.get(unitKey(m[3]))
  if (!Number.isFinite(value) || !from || !to || from.dim !== to.dim) return null
  const out = from.dim === 'temp' ? toTemp(value, from.name, to.name) : (value * from.f) / to.f
  const unit = to.dim === 'temp' ? `°${to.name.toUpperCase()}`.replace('°K', ' K') : to.name
  return {
    value: out,
    text: `${formatNumber(out)} ${unit}`,
    detail: `${formatNumber(value)} ${from.dim === 'temp' ? from.name.toUpperCase() : from.name} to ${to.name}`,
  }
}

const percent = (input: string): Answer | null => {
  const m = /^\s*([\d.,]+)\s*%\s*of\s*([\d.,]+)\s*$/i.exec(input)
  if (!m) return null
  const p = Number(m[1].replace(/,/g, ''))
  const n = Number(m[2].replace(/,/g, ''))
  if (!Number.isFinite(p) || !Number.isFinite(n)) return null
  const v = (p / 100) * n
  return { value: v, text: formatNumber(v), detail: `${formatNumber(p)}% of ${formatNumber(n)}` }
}

/** The answer to a palette query if it is a calculation or conversion, else null. A bare number is not an answer. */
export const quickAnswer = (input: string): Answer | null => {
  const s = input.trim().replace(/^=\s*/, '')
  if (!s || s.length > 120) return null
  const conv = convert(s) ?? percent(s)
  if (conv) return conv
  // Needs at least one operator, function or constant: "42" or "cats" alone are not calculations.
  if (!/[-+*/^%()×÷]|\d\s*x\s*\d|\b(pi|tau|sqrt|cbrt|abs|sin|cos|tan|ln|log2?|exp|round|floor|ceil)\b/i.test(s)) return null
  if (/^-?[\d.,]+$/.test(s)) return null
  const v = evaluate(s)
  return v === null ? null : { value: v, text: formatNumber(v), detail: s }
}
