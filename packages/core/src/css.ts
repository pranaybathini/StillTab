/**
 * Safe custom CSS. The product promise is that the new tab contacts nobody but the weather service, so a
 * user stylesheet may restyle the page but never load anything: no @import, no url() to anywhere but an
 * in-document `#fragment`, no image/font/paint functions that take a address, and no legacy script hooks.
 *
 * Method: (1) normalise the text the way a CSS tokenizer would see it (comments become a space, ident
 * escapes like `\75 rl` are decoded), (2) scan the normalised text once, string-aware, and drop whole
 * declarations or at-rules that contain a blocked construct, (3) repeat until nothing changes. Every
 * transformation happens before the final scan, so a trick cannot be assembled by our own edits.
 */

export const MAX_CSS_LENGTH = 20_000

export type CssRemovalKind = 'import' | 'external-url' | 'script-hook' | 'html' | 'too-long'
export type CssRemoval = { kind: CssRemovalKind; count: number }
export type SanitizedCss = { css: string; removed: CssRemoval[] }

export const CSS_REMOVAL_LABELS: Record<CssRemovalKind, string> = {
  import: '@import rules (the page loads nothing from the web)',
  'external-url': 'url() and image functions pointing outside the page',
  'script-hook': 'legacy script hooks (expression, behavior, -moz-binding)',
  html: 'HTML closing tags',
  'too-long': 'text beyond the size limit',
}

/** Functions that can fetch a resource. `url(#fragment)` is the one allowed form (same-document references). */
const FETCHING = new Set([
  'url',
  'src',
  'image',
  'image-set',
  '-webkit-image-set',
  'cross-fade',
  '-webkit-cross-fade',
  'element',
  '-moz-element',
  'paint',
])
const SCRIPT_FUNCTIONS = new Set(['expression', '-ms-expression'])
const SCRIPT_PROPERTIES = new Set(['behavior', '-ms-behavior', '-moz-binding', 'binding'])
const BLOCKED_AT_RULES = new Set(['import', 'namespace'])

const isHex = (c: string) => /[0-9a-fA-F]/.test(c)
const isNewline = (c: string | undefined) => c === '\n' || c === '\r' || c === '\f'
const isSpace = (c: string | undefined) => c === ' ' || c === '\t' || isNewline(c)
const isIdent = (c: string | undefined) => c !== undefined && (/[A-Za-z0-9_-]/.test(c) || c.charCodeAt(0) > 0x7f)
/** ASCII-only lowering: JS `toLowerCase` also maps U+212A (Kelvin) to "k", which CSS does not. */
const lower = (s: string) => s.replace(/[A-Z]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 32))

/** Skips a quoted string starting at `i` (on the quote); returns the index after it. Ends at a bare newline like a browser. */
const skipString = (s: string, i: number): number => {
  const q = s[i]
  let j = i + 1
  while (j < s.length) {
    const c = s[j]
    if (c === '\\') j += isNewline(s[j + 1]) && s[j + 1] === '\r' && s[j + 2] === '\n' ? 3 : 2
    else if (c === q) return j + 1
    else if (isNewline(c)) return j
    else j++
  }
  return s.length
}

/** Step 1: comments become a space (as a tokenizer separates tokens), safe ident escapes are decoded. */
const normalise = (input: string): string => {
  let out = ''
  let i = 0
  while (i < input.length) {
    const c = input[i]
    if (c === '"' || c === "'") {
      const end = skipString(input, i)
      out += input.slice(i, end)
      i = end
    } else if (c === '/' && input[i + 1] === '*') {
      const end = input.indexOf('*/', i + 2)
      out += ' '
      i = end < 0 ? input.length : end + 2
    } else if (c === '\\' && i + 1 < input.length && !isNewline(input[i + 1])) {
      let j = i + 1
      let code: number
      if (isHex(input[j])) {
        let hex = ''
        while (hex.length < 6 && isHex(input[j] ?? '')) hex += input[j++]
        if (input[j] === '\r' && input[j + 1] === '\n') j += 2
        else if (isSpace(input[j])) j++
        code = parseInt(hex, 16)
      } else {
        code = input.codePointAt(j)!
        j += code > 0xffff ? 2 : 1
      }
      const ch = String.fromCodePoint(code > 0x10ffff || code === 0 ? 0xfffd : code)
      // Only characters that mean the same thing escaped or not are decoded; quotes, parens etc. stay escaped.
      if (/^[A-Za-z0-9_-]$/.test(ch)) out += ch
      else out += input.slice(i, j)
      i = j
    } else {
      out += c === '\0' ? '�' : c
      i++
    }
  }
  return out
}

/** Reads the balanced argument of a function whose `(` is at `open`; returns the index after the closing `)`. */
const skipCall = (s: string, open: number): number => {
  let depth = 0
  let i = open
  while (i < s.length) {
    const c = s[i]
    if (c === '"' || c === "'") i = skipString(s, i)
    else if (c === '\\') i += 2
    else {
      if (c === '(') depth++
      else if (c === ')' && --depth === 0) return i + 1
      i++
    }
  }
  return s.length
}

/** Index of the end of the current declaration/at-rule: just before `;` or `}` outside strings/parens (a `;` is consumed). */
const declarationEnd = (s: string, from: number, stopAtBlock: boolean): { end: number; next: number } => {
  let i = from
  while (i < s.length) {
    const c = s[i]
    if (c === '"' || c === "'") i = skipString(s, i)
    else if (c === '\\') i += 2
    else if (c === '(') i = skipCall(s, i)
    else if (c === ';') return { end: i, next: i + 1 }
    else if (c === '}' || (stopAtBlock && c === '{')) return { end: i, next: i }
    else i++
  }
  return { end: s.length, next: s.length }
}

type Counts = Partial<Record<CssRemovalKind, number>>

/** Step 2: one pass that drops every declaration or at-rule containing a blocked construct. */
const scan = (s: string, counts: Counts): string => {
  let out = ''
  let declStart = 0 // index in `out` where the current declaration/prelude began
  let i = 0
  const drop = (kind: CssRemovalKind, resumeAt: number) => {
    counts[kind] = (counts[kind] ?? 0) + 1
    out = out.slice(0, declStart)
    i = resumeAt
  }
  while (i < s.length) {
    const c = s[i]
    if (c === '"' || c === "'") {
      const end = skipString(s, i)
      out += s.slice(i, end)
      i = end
    } else if (c === '@' && isIdent(s[i + 1])) {
      let j = i + 1
      while (isIdent(s[j])) j++
      if (BLOCKED_AT_RULES.has(lower(s.slice(i + 1, j)))) drop('import', declarationEnd(s, j, true).next)
      else {
        out += s.slice(i, j)
        i = j
      }
    } else if (isIdent(c) && !isIdent(s[i - 1])) {
      let j = i
      while (isIdent(s[j])) j++
      const name = lower(s.slice(i, j))
      let k = j
      while (isSpace(s[k])) k++
      if (s[j] === '(') {
        const end = skipCall(s, j)
        const arg = s.slice(j + 1, end - 1).trim()
        if (SCRIPT_FUNCTIONS.has(name)) drop('script-hook', declarationEnd(s, end, false).next)
        else if (FETCHING.has(name) && !(name === 'url' && /^#[\w-]+$/.test(arg))) drop('external-url', declarationEnd(s, end, false).next)
        else {
          out += s.slice(i, j)
          i = j
        }
      } else if (s[k] === ':' && SCRIPT_PROPERTIES.has(name)) {
        drop('script-hook', declarationEnd(s, k, false).next)
      } else {
        out += s.slice(i, j)
        i = j
      }
    } else {
      out += c
      i++
      if (c === ';' || c === '{' || c === '}') declStart = out.length
    }
  }
  return out
}

/** The returned `css` is safe to place in a <style> element. Idempotent. */
export const sanitizeCss = (text: string): SanitizedCss => {
  const counts: Counts = {}
  let css = text
  if (css.length > MAX_CSS_LENGTH) {
    css = css.slice(0, MAX_CSS_LENGTH)
    counts['too-long'] = 1
  }
  css = normalise(css)
  if (/<\//.test(css)) {
    counts.html = (css.match(/<\//g) ?? []).length
    css = css.replace(/<\//g, '')
  }
  // Fixpoint: removing a declaration can bring text together; it must be scanned again.
  for (let n = 0; n < 4; n++) {
    const next = scan(css, counts)
    if (next === css) break
    css = next
  }
  const removed = (Object.entries(counts) as [CssRemovalKind, number][]).map(([kind, count]) => ({ kind, count }))
  return { css, removed }
}
