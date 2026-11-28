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
  try {
    const parsed = new URL(url)
    const code = parsed.searchParams.get('code')
    if (!code) {
      const err = parsed.searchParams.get('error_description') ?? parsed.searchParams.get('error')
      return { ok: false, error: err ?? 'Sign-in was cancelled or returned no code.' }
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
  try {
    const launch = await App.getLaunchUrl()
    if (launch?.url?.startsWith(AUTH_REDIRECT_URL)) {
      void handleAuthCallbackUrl(launch.url).then(onResult)
    }
  } catch {
    // No launch URL — normal when the app was opened from the launcher.
  }
  return handle
}
