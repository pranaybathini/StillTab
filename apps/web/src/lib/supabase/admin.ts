import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { env } from '../env'

/**
 * Supabase with the service role: bypasses row-level security. Only for webhook handling, device linking and
 * entitlement checks, always scoped by a user id the server has verified.
 */
export const supabaseAdmin = () =>
  createClient(env.supabaseUrl!, env.supabaseService!, { auth: { persistSession: false, autoRefreshToken: false } })
