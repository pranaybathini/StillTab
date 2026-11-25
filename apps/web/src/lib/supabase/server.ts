import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { env } from '../env'

/** Supabase as the signed-in user (row-level security applies). */
export async function supabaseServer() {
  const store = await cookies()
  return createServerClient(env.supabaseUrl!, env.supabaseAnon!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options))
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  })
}

export async function currentUser() {
  const { data } = await (await supabaseServer()).auth.getUser()
  return data.user ?? null
}
