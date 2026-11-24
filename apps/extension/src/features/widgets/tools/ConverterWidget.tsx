import { useState } from 'react'
import { convertUnit, formatNumber, UNITS, type UnitKind } from '@stilltab/core'
import { inputClass, Segmented, Select } from '@stilltab/ui'

const KINDS: { value: UnitKind; label: string }[] = [
  { value: 'length', label: 'Length' },
  { value: 'weight', label: 'Weight' },
  { value: 'temperature', label: 'Temp' },
  { value: 'volume', label: 'Volume' },
  { value: 'speed', label: 'Speed' },
]

export function ConverterWidget() {
  const [kind, setKind] = useState<UnitKind>('length')
  const [value, setValue] = useState('1')
  const [from, setFrom] = useState('mi')
  const [to, setTo] = useState('km')
  const options = UNITS[kind].map((u) => ({ value: u.id, label: u.label }))
  const out = value.trim() === '' ? null : convertUnit(kind, Number(value), from, to)

  const changeKind = (k: UnitKind) => {
    setKind(k)
    setFrom(UNITS[k][0].id)
    setTo(UNITS[k][1].id)
  }

  return (
    <div className="grid gap-3">
      <Segmented label="Kind" value={kind} onChange={changeKind} options={KINDS} />
      <input aria-label="Value" className={inputClass} inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <Select label="From" hideLabel value={from} onChange={setFrom} options={options} />
        <Select label="To" hideLabel value={to} onChange={setTo} options={options} />
      </div>
      <p className="text-center font-display text-2xl tabular-nums text-fg" aria-live="polite">
        {out !== null ? formatNumber(out) : '–'}
      </p>
    </div>
  )
}
