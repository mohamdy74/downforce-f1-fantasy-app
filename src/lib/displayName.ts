// Display name: the username shown for the user in the league
// (header chip, Standings YOU row, leaderboard).
//
// Persistence:
//  * Signed in (Supabase configured + session): saved to the
//    public.profiles row (display_name column — exists in
//    supabase/schema.sql; RLS "own profile" lets a user write only
//    their own row). Loaded from there on sign-in so the name roams
//    across devices.
//  * Signed out, or Supabase unavailable: localStorage only
//    (key downforce:display-name), same pattern as lib/store.ts.
//  * A localStorage copy is always kept, so the name renders instantly
//    and survives offline use; the Supabase row is the source of truth
//    when signed in.
//
// Resolution order: custom name → Google account name → 'Momo' (demo).
import type { Session } from '@supabase/supabase-js'
import { getSupabase } from './supabase'
import { DEMO_USER_NAME } from '../data/season2027'

export const DISPLAY_NAME_MAX = 24
const KEY = 'downforce:display-name'

export function loadLocalDisplayName(): string | null {
  try {
    const raw = localStorage.getItem(KEY)
    const name = raw ? raw.trim() : ''
    return name ? name.slice(0, DISPLAY_NAME_MAX) : null
  } catch {
    return null
  }
}

export function saveLocalDisplayName(name: string): void {
  try {
    localStorage.setItem(KEY, name)
  } catch {
    // storage full / private mode — the name just won't persist locally
  }
}

/** First name from the Google account, or null when signed out. */
export function googleDisplayName(session: Session | null): string | null {
  if (!session) return null
  const fullName = (session.user.user_metadata?.full_name as string | undefined) ?? ''
  const first = fullName.split(' ')[0]?.trim()
  if (first) return first
  const emailName = session.user.email?.split('@')[0]?.trim()
  return emailName || null
}

/** The name shown for the user: custom → Google → demo 'Momo'. */
export function resolveDisplayName(custom: string | null, session: Session | null): string {
  return custom ?? googleDisplayName(session) ?? DEMO_USER_NAME
}

/** Load the signed-in user's display_name from their profiles row. */
export async function loadProfileDisplayName(userId: string): Promise<string | null> {
  const supabase = await getSupabase().catch(() => null)
  if (!supabase) return null
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', userId)
      .maybeSingle()
    if (error || !data?.display_name) return null
    const name = String(data.display_name).trim()
    return name ? name.slice(0, DISPLAY_NAME_MAX) : null
  } catch {
    return null
  }
}

/** Save the name to the signed-in user's profiles row. False on failure. */
export async function saveProfileDisplayName(userId: string, name: string): Promise<boolean> {
  const supabase = await getSupabase().catch(() => null)
  if (!supabase) return false
  try {
    const { error } = await supabase
      .from('profiles')
      .upsert({ id: userId, display_name: name }, { onConflict: 'id' })
    return !error
  } catch {
    return false
  }
}
