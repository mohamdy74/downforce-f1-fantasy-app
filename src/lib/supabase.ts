// Supabase client — LAZY (FE-04): the @supabase/supabase-js module is
// only fetched when auth is actually used, so a demo-mode first load
// fetches zero Supabase bytes. Previously this file statically imported
// createClient, which put the 230 kB supabase-vendor chunk on the
// critical path even though the app never talks to Supabase on start.
//
// One access path: getSupabase() — the real client, async, created
// once and cached (null when unconfigured). The old synchronous
// lazy-proxy export was removed 2026-12-19; its four call sites in
// auth.ts / displayName.ts were already async.
//
// Startup stays light on purpose: App only calls getSupabase() at
// launch when hasStoredSession() finds a persisted session to restore.
// Otherwise the client is not fetched at all (zero Supabase bytes on
// first load) and App subscribes via onSupabaseReady() instead, so the
// subscription is still established the moment auth is used (sign-in
// tap or deep-link callback). A signed-in user still gets session
// restore; a signed-out user costs nothing.
//
// Live project: downforce-2027, Google Auth enabled, sign-in verified
// working end-to-end on the phone (28 Nov 2026). When the vars are
// absent, the client is null and the app runs in local/demo mode
// (picks saved to localStorage only, auth button disabled).
// B-02: that silent demo mode is why production builds fail without
// the vars (vite.config.ts requireSupabaseEnv) — a clean-checkout
// build without them used to compile sign-in out of the app entirely.
// Never commit real keys; use a .env file (gitignored) or CI secrets.
import type { SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseConfigured = Boolean(url && anonKey)

/** Cached promise for the one real client (null when unconfigured). */
let clientPromise: Promise<SupabaseClient | null> | null = null
/** The resolved client, once created (null until then). */
let resolvedClient: SupabaseClient | null = null
/** Callbacks waiting for the client to be created (App's auth
 *  subscription — registered at startup without triggering the load). */
const readyListeners = new Set<(client: SupabaseClient) => void>()

/** Load the Supabase client on first use (dynamic import, so the
 *  vendor chunk is fetched only when auth is needed) and cache it.
 *  Auth is PKCE-only (SEC-03) — the options below must stay exactly
 *  as they are. A failed chunk load clears the cache so a later retry
 *  re-imports instead of re-rejecting forever. */
export function getSupabase(): Promise<SupabaseClient | null> {
  if (!clientPromise) {
    const created =
      supabaseConfigured && url && anonKey
        ? import('@supabase/supabase-js').then(({ createClient }) =>
            createClient(url, anonKey, { auth: { flowType: 'pkce' } }),
          )
        : Promise.resolve(null)
    clientPromise = created.then((client) => {
      if (client) {
        resolvedClient = client
        readyListeners.forEach((cb) => cb(client))
        readyListeners.clear()
      }
      return client
    })
    clientPromise = clientPromise.catch((err: unknown) => {
      clientPromise = null
      throw err
    })
  }
  return clientPromise
}

/** Run `cb` when the real client is first created — WITHOUT loading
 *  it. If it already exists, `cb` runs immediately. Returns an
 *  unsubscribe. App registers its auth subscription this way at
 *  startup, so sign-in (or a deep-link callback) still subscribes
 *  even though startup skipped the load. */
export function onSupabaseReady(cb: (client: SupabaseClient) => void): () => void {
  if (resolvedClient) {
    cb(resolvedClient)
    return () => undefined
  }
  readyListeners.add(cb)
  return () => {
    readyListeners.delete(cb)
  }
}

/** True when a Supabase session is persisted locally — i.e. a previous
 *  sign-in has a session worth restoring at startup. supabase-js
 *  persists the session under `sb-<project-ref>-auth-token` by default
 *  (the app sets no custom storageKey); the scan matches that shape
 *  rather than one exact key, so a project-ref change does not break
 *  it. Only a startup-load gate: a false answer just skips the eager
 *  load, and the client still loads the moment auth is used. */
export function hasStoredSession(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) return true
    }
    return false
  } catch {
    return false
  }
}
