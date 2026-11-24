import { useState } from 'react'
import { Copy, RefreshCw } from 'lucide-react'
import { makePassword, type PasswordOptions } from '@stilltab/core'
import { Button, Slider, Switch } from '@stilltab/ui'

const random = (n: number) => {
  // Rejection sampling keeps every character equally likely.
  const limit = Math.floor(0x100000000 / n) * n
  const buf = new Uint32Array(1)
  do crypto.getRandomValues(buf)
  while (buf[0] >= limit)
  return buf[0] % n
}

export function PasswordWidget() {
  const [o, setO] = useState<PasswordOptions>({ length: 16, upper: true, digits: true, symbols: false })
  const [pw, setPw] = useState(() => makePassword(o, random))
  const [copied, setCopied] = useState(false)
  const update = (patch: Partial<PasswordOptions>) => {
    const next = { ...o, ...patch }
    setO(next)
    setPw(makePassword(next, random))
    setCopied(false)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pw)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="grid gap-3">
      <p className="break-all rounded-field bg-surface-sunken px-3 py-2.5 font-mono text-base text-fg select-all" aria-live="polite">
        {pw}
      </p>
      <div className="flex gap-2">
        <Button variant="primary" size="sm" icon={<Copy size={14} />} onClick={() => void copy()}>
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={() => update({})}>
          New
        </Button>
      </div>
      <Slider label="Length" min={8} max={40} step={1} value={o.length} onChange={(v) => update({ length: v })} />
      <Switch label="Capital letters" checked={o.upper} onChange={(v) => update({ upper: v })} />
      <Switch label="Numbers" checked={o.digits} onChange={(v) => update({ digits: v })} />
      <Switch label="Symbols" checked={o.symbols} onChange={(v) => update({ symbols: v })} />
    </div>
  )
}
