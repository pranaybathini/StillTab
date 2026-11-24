import { createContext, useContext } from 'react'
import { dayKey, readWidgetData, widgetDefinition as wd, writeWidgetData, type Workspace } from '@stilltab/core'
import { useWorkspace } from '@/state/store'
import type { FieldLocation } from './context'

/** Legacy bindings: data field name -> existing workspace key. Fields without one use the bucket. */
export type FieldBindings = Record<string, keyof Workspace>

const setAny = (set: (k: keyof Workspace, v: unknown) => void, key: keyof Workspace, value: unknown) => set(key, value)

/**
 * When provided, fields read and write here instead of the workspace. The
 * builder's live preview uses it so trying a widget never saves anything.
 */
export type FieldSandbox = { values: Record<string, unknown>; write: (name: string, value: unknown) => void }
export const FieldSandboxContext = createContext<FieldSandbox | null>(null)

/** Read/write one declared data field, wherever it is stored. */
export function useField(field: wd.Field, at: FieldLocation): [string, (text: string) => void] {
  const sandbox = useContext(FieldSandboxContext)
  const stored = useWorkspace((s) => (at.kind === 'workspace' ? s[at.key] : readWidgetData(s.widgetData, at.widget, at.name)))
  const set = useWorkspace((s) => s.set) as (k: keyof Workspace, v: unknown) => void

  const write = (text: string) => {
    const value = wd.writeField(field, text, dayKey())
    if (sandbox) return sandbox.write(at.kind === 'bucket' ? at.name : String(at.key), value)
    if (at.kind === 'workspace') setAny(set, at.key, value)
    // Read the latest bucket at write time: a debounced write from one block must not undo a sibling's newer write.
    else set('widgetData', writeWidgetData(useWorkspace.getState().widgetData, at.widget, at.name, value))
  }
  const raw = sandbox ? sandbox.values[at.kind === 'bucket' ? at.name : String(at.key)] : stored
  return [wd.readField(field.kind, raw, dayKey()), write]
}
