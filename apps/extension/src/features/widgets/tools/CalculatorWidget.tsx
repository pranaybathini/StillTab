import { useState } from 'react'
import { palette } from '@stilltab/core'
import { inputClass } from '@stilltab/ui'

const KEYS = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '(', '+', ')', 'C', '⌫', '=']
const map = (k: string) => (k === '÷' ? '/' : k === '×' ? '*' : k === '−' ? '-' : k)

export function CalculatorWidget() {
  const [expr, setExpr] = useState('')
  const result = expr.trim() ? palette.evaluate(expr) : null
  const press = (k: string) => {
    if (k === 'C') return setExpr('')
    if (k === '⌫') return setExpr((e) => e.slice(0, -1))
    if (k === '=') return result !== null && setExpr(String(Number(result.toPrecision(12))))
    setExpr((e) => e + map(k))
  }
  return (
    <div className="grid h-full grid-rows-[auto_auto_minmax(0,1fr)] gap-3">
      <input
        aria-label="Expression"
        className={`${inputClass} text-right tabular-nums`}
        value={expr}
        onChange={(e) => setExpr(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && press('=')}
        placeholder="12 * (3 + 4)"
        inputMode="decimal"
      />
      <p className="h-6 text-right text-lg tabular-nums text-fg" aria-live="polite">
        {result !== null ? `= ${Number(result.toPrecision(12))}` : ''}
      </p>
      <div className="grid auto-rows-[minmax(2.5rem,1fr)] grid-cols-4 gap-1.5">
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => press(k)}
            className="min-h-10 rounded-field bg-surface-sunken text-base text-fg transition-colors hover:bg-surface-hover active:scale-95 focus-visible:outline-2 focus-visible:outline-accent"
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  )
}
