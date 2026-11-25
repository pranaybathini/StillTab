'use server'
import { revalidatePath } from 'next/cache'
import { supabaseServer } from '@/lib/supabase/server'

/** Unlinks one of the user's own browsers. Row-level security ensures it can only touch their rows. */
export async function unlinkDevice(form: FormData) {
  const id = String(form.get('id') ?? '')
  if (!/^[0-9a-f-]{36}$/.test(id)) return
  await (await supabaseServer()).from('devices').delete().eq('id', id)
  revalidatePath('/account')
}
