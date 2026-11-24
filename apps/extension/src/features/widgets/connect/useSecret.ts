import { useCallback, useEffect, useState } from 'react'
import { secrets, type SecretName } from '@/shared/platform/secrets'

/** The stored secret: undefined while loading, null when not connected. */
export function useSecret(name: SecretName) {
  const [value, setValue] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    let live = true
    void secrets.get(name).then((v) => live && setValue(v))
    return () => {
      live = false
    }
  }, [name])
  const save = useCallback(
    async (v: string | null) => {
      if (v === null) await secrets.remove(name)
      else if (!(await secrets.set(name, v))) throw new Error('Couldn’t save on this device.')
      setValue(v)
    },
    [name],
  )
  return [value, save] as const
}
