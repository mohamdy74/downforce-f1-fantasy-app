// Google sign-in for the Capacitor Android app.
//
// Flow (PKCE, via the system browser / Custom Tab):
//   1. startGoogleSignIn() asks Supabase for an OAuth URL with
//      skipBrowserRedirect so we get the URL back instead of being
//      redirected, then opens it with Capacitor Browser.
//   2. Google redirects to our custom scheme
//      com.downforce.fantasy://login-callback?code=...
//      (registered as an intent-filter on MainActivity, and it must also
//      be listed in Supabase Dashboard -> Authentication -> URL
//      Configuration -> Redirect URLs).
//   3. App.addListener('appUrlOpen') (plus App.getLaunchUrl() for a cold
//      start) hands the callback URL to handleAuthCallbackUrl(), which
//      closes the browser and exchanges the code for a session.
//
// Fixes for the "cancelled or returned no code" report (28 Nov 2026):
//   * A callback URL can arrive carrying NOTHING — no ?code=, no error,
//     no token. That happens when Android re-delivers the app's launch
//     intent (e.g. the app is reopened / the WebView remounts and
//     getLaunchUrl() returns the stale deep link), not when the user
//     actually cancels. Showing a red "Sign-in failed" banner for that
//     is wrong, so a bare callback is now ignored silently.
//   * The same callback URL must never be processed twice: the PKCE
//     code is single-use, and re-exchanging it (or re-showing its
//     error) on every app start is a bug. Handled URLs are remembered
//     for the lifetime of the app process (as hashes, not full URLs —
//     SEC-11: a callback URL can carry tokens, so it must never sit
//     whole in memory).
//   * Tokens in the URL fragment (#access_token=..., implicit flow)
//     are NOT honoured anymore (SEC-03): auth runs PKCE only, so a
//     callback with no ?code= is a bare/stale redirect and is ignored
//     silently — or, if it carries an error, the error is shown.
//   * If the user closes the browser tab themselves, the Browser
//     'browserFinished' event clears the in-progress state silently
//     (see App.tsx) — no error banner for a plain cancel.
//
// Nothing here is faked: if Supabase is not configured, or any step
// fails, the caller gets an error string to show on screen.
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import type { PluginListenerHandle } from '@capacitor/core'
import { getSupabase } from './supabase'

export const AUTH_REDIRECT_URL = 'com.downforce.fantasy://login-callback'

export interface AuthResult {
  ok: boolean
  error?: string
  /** True when nothing actually happened (bare/stale callback) — the UI
   *  should stay quiet instead of showing a "Sign-in failed" banner. */
  silent?: boolean
}

/** Hashes of callback URLs already handled in this app process
 *  (single-use codes). Only the hash is kept (SEC-11): a callback URL
 *  can carry tokens, so the full URL must never sit in memory. The
 *  hash is a dedup key only, not a security hash — a collision would
 *  merely make a duplicate callback be ignored, which is the safe
 *  direction. */
const handledCallbackUrlHashes = new Set<string>()
/** getLaunchUrl() is only consulted once per app process. */
let launchUrlChecked = false

/** FNV-1a 32-bit hash, hex — small, sync, no dependency. */
function hashUrl(url: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < url.length; i++) {
    hash ^= url.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16)
}

function markHandled(url: string): boolean {
  const hash = hashUrl(url)
  if (handledCallbackUrlHashes.has(hash)) return false
  handledCallbackUrlHashes.add(hash)
  return true
}

/** Read a param from the query string only. The URL fragment is never
 *  read: with PKCE the code (and any error) arrives in the query, and
 *  fragment tokens belong to the removed implicit flow (SEC-03). */
function callbackParam(parsed: URL, name: string): string | null {
  return parsed.searchParams.get(name)
}

export async function startGoogleSignIn(): Promise<AuthResult> {
  const supabase = await getSupabase().catch(() => null)
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured yet.' }
  }
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: AUTH_REDIRECT_URL, skipBrowserRedirect: true },
    })
    if (error) return { ok: false, error: error.message }
    if (!data.url) {
      return { ok: false, error: 'Google sign-in did not return a login URL.' }
    }
    await Browser.open({ url: data.url })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Sign-in failed.' }
  }
}

export async function cancelGoogleSignIn(): Promise<void> {
  try {
    await Browser.close()
  } catch {
    // Browser was already closed or never opened — nothing to do.
  }
}

export async function handleAuthCallbackUrl(url: string): Promise<AuthResult> {
  // Never process the same callback twice (single-use PKCE code, and a
  // stale launch intent re-delivered on app restart).
  if (!markHandled(url)) {
    return { ok: false, silent: true }
  }
  try {
    const parsed = new URL(url)
    const code = callbackParam(parsed, 'code')

    if (!code) {
      const err =
        callbackParam(parsed, 'error_description') ?? callbackParam(parsed, 'error')
      // No code AND no error: a bare/stale redirect (e.g. Android
      // re-delivered the launch intent). Not a real failure — stay quiet.
      if (!err) return { ok: false, silent: true }
      return { ok: false, error: err }
    }
    await cancelGoogleSignIn()
    const supabase = await getSupabase().catch(() => null)
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured yet.' }
    }
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Sign-in failed.' }
  }
}

/** Register the deep-link listener once (call from the App root effect). */
export async function registerAuthListener(
  onResult: (result: AuthResult) => void,
): Promise<PluginListenerHandle> {
  const handle = await App.addListener('appUrlOpen', ({ url }) => {
    if (url.startsWith(AUTH_REDIRECT_URL)) {
      void handleAuthCallbackUrl(url).then(onResult)
    }
  })
  // Cold start: the launch URL may already be waiting when we mount.
  // Only once per app process — a stale launch intent must not re-fire
  // the callback (and its error) on every restart.
  if (!launchUrlChecked) {
    launchUrlChecked = true
    try {
      const launch = await App.getLaunchUrl()
      if (launch?.url?.startsWith(AUTH_REDIRECT_URL)) {
        void handleAuthCallbackUrl(launch.url).then(onResult)
      }
    } catch {
      // No launch URL — normal when the app was opened from the launcher.
    }
  }
  return handle
}
