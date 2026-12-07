// Supabase client — LAZY (FE-04): the @supabase/supabase-js module is
// only fetched when auth is actually used, so a demo-mode first load
// fetches zero Supabase bytes. Previously this file statically imported
// createClient, which put the 230 kB supabase-vendor chunk on the
// critical path even though the app never talks to Supabase on start.
//
// Two access paths, same client:
//   * getSupabase() — the real client, async. New code (App.tsx) uses
//     this. The client is created once and cached.
//   * supabase — the legacy synchronous export, kept ONLY so auth.ts
//     and displayName.ts keep working unchanged. It is a lazy proxy:
//     every property access / call is recorded and replayed against
//     the real client once it loads, and the proxy is thenable, so
//     `await supabase.auth.signInWithOAuth(...)` and
//     `await supabase.from('profiles').select(...).eq(...).maybeSingle()`
//     behave exactly as before. One thing it CANNOT do: synchronously
//     return a value — auth.onAuthStateChange()'s subscription object
//     is a sync return, so that call site uses getSupabase() instead.
//     If you need a new sync-returning Supabase call, use getSupabase().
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

/** One recorded step in a lazy proxy chain: a property read, or a
 *  method call with its arguments. */
type PathStep = PropertyKey | { args: unknown[] }

/** Replay a recorded chain against the real client. Method calls run
 *  with their parent object as `this` — Supabase methods (GoTrue,
 *  PostgREST builders) read instance state, so an unbound call would
 *  break. The final value is awaited: a thenable builder (e.g. the
 *  result of .maybeSingle()) unwraps to its { data, error }. */
async function resolvePath(path: PathStep[]): Promise<unknown> {
  let cur: unknown = await getSupabase()
  let parent: unknown = null
  for (const step of path) {
    if (typeof step === 'object' && step !== null && 'args' in step) {
      if (typeof cur !== 'function') return cur
      cur = (cur as (...args: unknown[]) => unknown).apply(parent, step.args)
    } else {
      parent = cur
      cur = (cur as Record<PropertyKey, unknown> | null | undefined)?.[step as PropertyKey]
    }
  }
  return cur
}

/** A proxy that records property reads / calls instead of executing
 *  them, then replays the chain once the real client has loaded.
 *  Thenable, so `await` on any recorded chain resolves to the real
 *  result. Symbols behave like a plain object (no recorded step), so
 *  inspection and equality checks see nothing odd. */
function lazyProxy(path: PathStep[] = []): unknown {
  const target = () => undefined
  return new Proxy(target, {
    get(_t, prop) {
      // `await proxy` / `.then(...)` — resolve the recorded chain.
      if (prop === 'then') {
        return (resolve: (value: unknown) => void, reject?: (err: unknown) => void) =>
          resolvePath(path).then(resolve, reject)
      }
      if (typeof prop === 'symbol') return undefined
      return lazyProxy([...path, prop])
    },
    apply(_t, _thisArg, args) {
      return lazyProxy([...path, { args }])
    },
  })
}

/** Legacy synchronous export for auth.ts / displayName.ts (see header).
 *  Null when Supabase is not configured, exactly as before. */
export const supabase: SupabaseClient | null = supabaseConfigured
  ? (lazyProxy() as SupabaseClient)
  : null
