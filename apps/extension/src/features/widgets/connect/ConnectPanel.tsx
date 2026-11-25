import { useState, type ReactNode } from 'react'
import { LoaderCircle, Lock } from 'lucide-react'
import { Button, inputClass } from '@stilltab/ui'
import { hasOrigin, requestOrigin, revokeOrigin } from '@/shared/platform/network'

export type Prepared = { ok: true; value: string; origin: string } | { ok: false; message: string }

type Props = {
  /** Why connecting is worth it, in one line. */
  intro: ReactNode
  fieldLabel: string
  placeholder: string
  /** Hide what is typed (tokens). */
  masked?: boolean
  /** Where to find it, shown under the field. */
  help: ReactNode
  /** Why the one host is needed, finishing "so Stilltab can …". Shown before the browser's own prompt. */
  why?: string
  /** What is shared, with whom. Always shown: the user decides with this in view. */
  disclosure: string
  /** Turns the pasted text into the stored value and the one origin to ask the browser for. */
  prepare: (input: string) => Prepared
  /** Checks the credentials really work. Runs after permission is granted; throw an Error to refuse. */
  verify: (value: string) => Promise<void>
  /** Saves the value. */
  onConnect: (value: string) => Promise<void>
}

/**
 * The one connect flow for integration widgets: paste a credential, allow the one site it needs (a browser
 * prompt, started by this click), check it works, then store it on this device. A failed check hands the
 * permission back so nothing is left half-connected.
 */
export function ConnectPanel({ intro, fieldLabel, placeholder, masked, help, why, disclosure, prepare, verify, onConnect }: Props) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [denied, setDenied] = useState(false)
  const next = prepare(text)
  const host = next.ok ? next.origin.replace(/^https:\/\//, '').replace(/\/\*$/, '') : undefined

  const connect = async () => {
    const p = prepare(text)
    if (!p.ok) return setError(p.message)
    setError(undefined)
    setDenied(false)
    setBusy(true)
    // The browser only shows its prompt if this runs straight from the click, so nothing is awaited before it.
    const had = hasOrigin(p.origin)
    const granted = await requestOrigin(p.origin)
    if (!granted) {
      setBusy(false)
      setDenied(true)
      return setError(
        `Access to ${p.origin.replace(/^https:\/\//, '').replace(/\/\*$/, '')} wasn’t allowed, so nothing was connected. Choose Try again when you’re ready.`,
      )
    }
    try {
      await verify(p.value)
      await onConnect(p.value)
    } catch (e) {
      if (!(await had)) await revokeOrigin(p.origin)
      setError(e instanceof Error ? e.message : 'Couldn’t connect.')
      setBusy(false)
    }
  }

  return (
    <form
      className="grid grid-cols-[minmax(0,1fr)] gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        void connect()
      }}
    >
      <p className="text-sm text-fg-muted">{intro}</p>
      <label className="grid gap-1.5">
        <span className="text-sm text-fg">{fieldLabel}</span>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          type={masked ? 'password' : 'text'}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          className={inputClass}
        />
      </label>
      <p className="text-xs text-fg-subtle">{help}</p>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {host && why && (
        <p className="text-xs text-fg-muted">
          Next, your browser will ask to let Stilltab access <span className="font-medium text-fg">{host}</span> {why}
        </p>
      )}
      <Button
        type="submit"
        variant="primary"
        disabled={busy || !text.trim()}
        icon={busy ? <LoaderCircle size={15} className="animate-spin" /> : undefined}
      >
        {busy ? 'Connecting…' : denied ? 'Try again' : 'Connect'}
      </Button>
      <p className="flex items-start gap-1.5 text-xs text-fg-subtle">
        <Lock size={12} className="mt-0.5 shrink-0" aria-hidden />
        <span>{disclosure}</span>
      </p>
    </form>
  )
}

/** Forgets the credential and gives the site permission back to the browser. */
export const disconnect = async (origin: string | undefined, forget: () => Promise<void>): Promise<void> => {
  await forget()
  if (origin) await revokeOrigin(origin)
}
