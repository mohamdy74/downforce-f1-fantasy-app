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
//     for the lifetime of the app process.
//   * Tokens returned in the URL fragment (#access_token=..., implicit
//     flow) are now honoured too, instead of being misread as "no code".
//   * If the user closes the browser tab themselves, the Browser
//     'browserFinished' event clears the in-progress state silently
//     (see App.tsx) — no error banner for a plain cancel.
//
// Nothing here is faked: if Supabase is not configured, or any step
// fails, the caller gets an error string to show on screen.
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import type { PluginListenerHandle } from '@capacitor/core'
import { supabase } from './supabase'

export const AUTH_REDIRECT_URL = 'com.downforce.fantasy://login-callback'

export interface AuthResult {
  ok: boolean
  error?: string
  /** True when nothing actually happened (bare/stale callback) — the UI
   *  should stay quiet instead of showing a "Sign-in failed" banner. */
  silent?: boolean
}

/** Callback URLs already handled in this app process (single-use codes). */
const handledCallbackUrls = new Set<string>()
/** getLaunchUrl() is only consulted once per app process. */
let launchUrlChecked = false

function markHandled(url: string): boolean {
  if (handledCallbackUrls.has(url)) return false
  handledCallbackUrls.add(url)
  return true
}

/** Read a param from the query string OR the URL fragment (#...). */
function callbackParam(parsed: URL, name: string): string | null {
  const fromQuery = parsed.searchParams.get(name)
  if (fromQuery) return fromQuery
  if (parsed.hash.length > 1) {
    const fragment = new URLSearchParams(parsed.hash.slice(1))
    return fragment.get(name)
  }
  return null
}

export async function startGoogleSignIn(): Promise<AuthResult> {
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

    // Implicit-flow fallback: tokens in the fragment, no code.
    const accessToken = callbackParam(parsed, 'access_token')
    const refreshToken = callbackParam(parsed, 'refresh_token')
    if (!code && accessToken) {
      await cancelGoogleSignIn()
      if (!supabase) {
        return { ok: false, error: 'Supabase is not configured yet.' }
      }
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken ?? '',
      })
      if (error) return { ok: false, error: error.message }
      return { ok: true }
    }

    if (!code) {
      const err =
        callbackParam(parsed, 'error_description') ?? callbackParam(parsed, 'error')
      // No code AND no error: a bare/stale redirect (e.g. Android
      // re-delivered the launch intent). Not a real failure — stay quiet.
      if (!err) return { ok: false, silent: true }
      return { ok: false, error: err }
    }
    await cancelGoogleSignIn()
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
