// Supabase client — configured when VITE_SUPABASE_URL and
// VITE_SUPABASE_ANON_KEY are set (local .env, or the GitHub repo Secrets
// for CI builds). Live project: downforce-2027, Google Auth enabled,
// sign-in verified working end-to-end on the phone (28 Nov 2026).
// When the vars are absent, `supabase` is null and the app runs in
// local/demo mode (picks saved to localStorage only, auth button disabled).
// Never commit real keys; use a .env file (gitignored) or CI secrets.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseConfigured = Boolean(url && anonKey)

export const supabase: SupabaseClient | null =
  supabaseConfigured && url && anonKey ? createClient(url, anonKey) : null
