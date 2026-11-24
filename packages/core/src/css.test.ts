import { describe, expect, it } from 'vitest'
import { MAX_CSS_LENGTH, sanitizeCss } from './css'

const clean = (s: string) => sanitizeCss(s).css
const kinds = (s: string) => sanitizeCss(s).removed.map((r) => r.kind)

describe('sanitizeCss: allowed', () => {
  it('leaves ordinary CSS unchanged', () => {
    const css = '#st-root { --st-clock-ink: #fff; }\n.x:hover > a[href="a;b"] { color: red; content: "url(http://x)"; }'
    expect(sanitizeCss(css)).toEqual({ css, removed: [] })
  })
  it('keeps gradients, var(), calc() and same-document url(#id)', () => {
    const css = 'a{background:linear-gradient(red,blue);width:calc(var(--a) + 1px);filter:url(#blur)}'
    expect(clean(css)).toBe(css)
  })
  it('keeps strings that merely look dangerous', () => {
    const css = 'a::after{content:"@import url(http://evil)"}'
    expect(clean(css)).toBe(css)
  })
  it('keeps other declarations next to a removed one', () => {
    expect(clean('a{color:red;background:url(http://x/y.png);margin:0}')).toBe('a{color:red;margin:0}')
  })
})

describe('sanitizeCss: remote resources', () => {
  const hostile = [
    '@import url(https://evil.test/a.css);',
    '@import "https://evil.test/a.css";',
    '@IMPORT url("//evil.test/a.css") screen;',
    '@import/**/"https://evil.test/a.css";',
    '@\\69mport "https://evil.test/a.css";',
    '@\\000069mport "https://evil.test/a.css";',
    '@namespace url(http://evil.test);',
    'a{background:url(http://evil.test/x.png)}',
    'a{background:URL(https://evil.test/x.png)}',
    'a{background:url( "https://evil.test/x.png" )}',
    "a{background:url('//evil.test/x.png')}",
    'a{background:url(data:image/svg+xml;base64,AAAA)}',
    'a{background:url(/relative/x.png)}',
    'a{background:\\75 rl(http://evil.test)}',
    'a{background:\\75rl(http://evil.test)}',
    'a{background:u\\72 l(http://evil.test)}',
    'a{background:\\55\\52\\4c(http://evil.test)}',
    'a{background:\\000075\\000072\\00006c(http://evil.test)}',
    'a{background:\\u\\r\\l(http://evil.test)}',
    'a{background:image-set("http://evil.test/x.png" 1x)}',
    'a{background:-webkit-image-set(url(http://evil.test/x.png) 1x)}',
    'a{background:image("http://evil.test/x.png")}',
    'a{background:cross-fade(url(http://evil.test/x.png), red)}',
    'a{background:src("http://evil.test/x.png")}',
    'a{list-style:url(http://evil.test/x.png)}',
    'a{cursor:url(http://evil.test/x.cur), auto}',
    '@font-face{font-family:x;src:url(http://evil.test/f.woff2)}',
    'a{--x:url(http://evil.test/x.png);background:var(--x)}',
    'a{background:linear-gradient(red,blue),url(http://evil.test/x.png)}',
    'a{background:foo(bar(url(http://evil.test/x.png)))}',
    '@media screen{@supports (display:grid){a{background:url(http://evil.test)}}}',
    'a{background:url(http://evil.test/x.png',
    'a{background:url(http://evil.test/x.png);}\u0000',
  ]
  it.each(hostile)('removes %s', (css) => {
    const out = clean(css).toLowerCase()
    expect(out).not.toContain('evil')
    expect(out).not.toMatch(/url\(|@import|@namespace|image-set|data:/)
  })

  it('treats comments inside a token as a separator, so the output cannot assemble a url', () => {
    const out = clean('a{background:u/**/rl(http://evil.test)}')
    expect(out).not.toMatch(/url\(/i)
  })
  it('does not trust a comment to hide an @import from the scanner', () => {
    expect(clean('/* ok */ @import url(http://evil.test); a{color:red}')).not.toContain('evil')
    expect(clean('@import/*x*/url(http://evil.test);a{color:red}')).not.toContain('evil')
  })
  it('does not treat a comment-looking string as a comment', () => {
    expect(clean('a{content:"/*"} b{background:url(http://evil.test)} c{content:"*/"}')).not.toContain('evil')
  })
  it('keeps scanning after an unterminated string', () => {
    expect(clean('a{content:"x\n} b{background:url(http://evil.test)}')).not.toContain('evil')
  })
  it('is not fooled by the Kelvin sign or other unicode lookalikes (they are not ASCII letters in CSS)', () => {
    // Harmless in a browser (not a url function) and must not crash or mangle.
    expect(clean('a{background:urⅱ(x)}')).toContain('a{')
  })
  it('catches every spelling of "url" built from escapes (case, padding, trailing space)', () => {
    const spell = (c: string, mode: number) => {
      const hex = c.charCodeAt(0).toString(16)
      return [c, `\\${hex} `, `\\${hex.padStart(6, '0')}`, `\\${hex.toUpperCase()} `][mode]
    }
    for (let a = 0; a < 4; a++)
      for (let b = 0; b < 4; b++)
        for (let c = 0; c < 4; c++) {
          const name = [spell('u', a), spell('r', b), spell('l', c)].join('')
          for (const css of [`a{background:${name}(http://evil.test)}`, `a{background:${name.toUpperCase()}(http://evil.test)}`]) {
            expect(clean(css)).not.toContain('evil')
          }
        }
  })
  it('reports what it removed', () => {
    expect(kinds('@import url(x); a{background:url(http://x)}')).toEqual(['import', 'external-url'])
    expect(sanitizeCss('a{background:url(http://x)} b{background:url(http://y)}').removed).toEqual([{ kind: 'external-url', count: 2 }])
  })
})

describe('sanitizeCss: script hooks and breakouts', () => {
  it.each([
    'a{width:expression(alert(1))}',
    'a{width:EXPRESSION(alert(1))}',
    'a{width:\\65xpression(alert(1))}',
    'a{behavior:url(x.htc)}',
    'a{BEHAVIOR : url(x.htc)}',
    'a{-moz-binding:url("http://evil.test/x.xml#b")}',
    'a{-moz-binding:none}',
    'a{\\62 ehavior:none}',
  ])('removes %s', (css) => {
    const r = sanitizeCss(css)
    expect(r.css).not.toMatch(/expression\(|behavior|-moz-binding|evil/i)
    expect(r.removed.length).toBeGreaterThan(0)
  })
  it('keeps a property that merely starts with the same letters', () => {
    expect(clean('a{behaviors-x:1;binding-x:2}')).toBe('a{behaviors-x:1;binding-x:2}')
  })
  it('removes </style> sequences however they are cased or split', () => {
    for (const css of ['a{}</style><script>alert(1)</script>', 'a{}</STYLE>', 'a{}<</style>/style>', 'a{content:"</style>"}']) {
      expect(clean(css)).not.toMatch(/<\//)
    }
    expect(kinds('</style>')).toContain('html')
  })
  it('caps the length and says so', () => {
    const r = sanitizeCss('a{color:red}'.repeat(5000))
    expect(r.css.length).toBeLessThanOrEqual(MAX_CSS_LENGTH)
    expect(r.removed).toContainEqual({ kind: 'too-long', count: 1 })
  })
  it('does not hang on pathological input', () => {
    const t = Date.now()
    sanitizeCss('('.repeat(10000) + 'url('.repeat(2000) + '\\'.repeat(5000) + '"'.repeat(3000))
    expect(Date.now() - t).toBeLessThan(1500)
  })
  it('is idempotent', () => {
    for (const css of ['a{background:\\75 rl(http://x)}', '@import "x"; a{color:red}', 'a{width:expression(1)}b{c:d}</style>']) {
      const once = clean(css)
      expect(clean(once)).toBe(once)
    }
  })
})
