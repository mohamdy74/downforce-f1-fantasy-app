// Supabase client — intentionally NOT configured yet.
// See docs/SUPABASE.md for the wiring steps. Until VITE_SUPABASE_URL and
// VITE_SUPABASE_ANON_KEY are set, `supabase` is null and the app runs in
// local/demo mode (picks saved to localStorage only, auth button disabled).
// Never commit real keys; use a .env file (gitignored) or CI secrets.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseConfigured = Boolean(url && anonKey)

export const supabase: SupabaseClient | null =
  supabaseConfigured && url && anonKey ? createClient(url, anonKey) : null
