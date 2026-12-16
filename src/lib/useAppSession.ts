// Downforce — app session hook (extracted verbatim from App.tsx):
// the auth session (restore on start, live onAuthStateChange
// subscription, deep-link listener), the SEC-17 pending sign-out
// retry, and the display-name resolution (PROD-10) — the cluster
// that used to make every auth/name edit touch the app root.
// App.tsx re-exports the pure helpers so the test imports hold.

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import type { PluginListenerHandle } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { DEMO_USER_NAME } from '../data/season2027'
import {
  googleDisplayName,
  loadLocalDisplayName,
  loadProfileDisplayName,
  resolveDisplayName,
  saveLocalDisplayName,
  saveProfileDisplayName,
} from './displayName'
import { getSupabase, hasStoredSession, onSupabaseReady, supabaseConfigured } from './supabase'
import { cancelGoogleSignIn, registerAuthListener, startGoogleSignIn } from './auth'

/* --- PROD-10: a local display name must not shadow the server name
   forever. The local copy is written by three different causes and
   only one of them is the user choosing a name on THIS device:
   (a) the user saves a name in Profile — explicit, local wins;
   (b) a previous sign-in roamed the server name down — not explicit,
   the server wins next time; (c) demo/shared-device use left a stale
   name behind — not this user's choice, the server wins.
   The flag records WHO set the local name (user id, or 'local' when
   set while signed out), so the profile-load effect can tell (a)
   from (b)/(c). It is set only by handleSaveDisplayName — never by
   the roam-down effect itself. --- */
const CUSTOM_NAME_SET_BY_KEY = 'downforce:display-name-set-by'

export function loadCustomNameSetBy(): string | null {
  try {
    const raw = localStorage.getItem(CUSTOM_NAME_SET_BY_KEY)
    return raw ? raw : null
  } catch {
    return null
  }
}

export function markCustomNameSetBy(userId: string | null): void {
  try {
    localStorage.setItem(CUSTOM_NAME_SET_BY_KEY, userId ?? 'local')
  } catch {
    // storage full / private mode — the flag just won't persist
  }
}

/** Should the fetched server name replace the local one? True unless
 *  THIS user explicitly set the local name on this device, and only
 *  when the local name didn't change while the fetch was in flight
 *  (a just-saved name must never be clobbered). */
export function shouldApplyServerName(args: {
  serverName: string | null
  localNameAtStart: string | null
  localNameNow: string | null
  setBy: string | null
  userId: string
}): boolean {
  if (!args.serverName) return false
  if (args.setBy === args.userId) return false
  return args.localNameNow === args.localNameAtStart
}

/* --- SEC-17: a failed global sign-out leaves the refresh token valid
   server-side — and the SDK keeps the session in storage too (see
   _signOut in @supabase/auth-js: a network/5xx error returns early
   before the local session is removed). The app used to ignore the
   returned `{ error }` entirely and clear the session locally, so
   the user looked signed out while the token stayed alive (and the
   session silently restored on next launch). The pending record below
   is the retry: the captured access token is revoked when the app is
   back online. Only the access token is stored — it is already
   persisted by the SDK in the sb-*-auth-token key, so this adds no
   new exposure, and the stored JSON is shape-checked on load
   (QA-01 lesson: never trust stored JSON). --- */
const PENDING_SIGNOUT_KEY = 'downforce:pending-signout-revoke'

export type PendingSignout = { userId: string; accessToken: string }

export function loadPendingSignout(): PendingSignout | null {
  try {
    const raw = localStorage.getItem(PENDING_SIGNOUT_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as Record<string, unknown>).userId === 'string' &&
      typeof (parsed as Record<string, unknown>).accessToken === 'string'
    ) {
      return parsed as PendingSignout
    }
    return null
  } catch {
    return null
  }
}

export function savePendingSignout(pending: PendingSignout): void {
  try {
    localStorage.setItem(PENDING_SIGNOUT_KEY, JSON.stringify(pending))
  } catch {
    // storage full / private mode — the retry just won't survive a restart
  }
}

export function clearPendingSignout(): void {
  try {
    localStorage.removeItem(PENDING_SIGNOUT_KEY)
  } catch {
    // already gone or storage unavailable — nothing to do
  }
}

/** True when a revocation attempt is settled: no error, or the token
 *  is already dead server-side (401/403/404 — the auth server
 *  answers those for unknown/expired sessions). Any other error
 *  (network, 5xx) means "not revoked yet — keep the pending record". */
export function isRevocationSettled(error: { status?: number } | null): boolean {
  if (!error) return true
  return error.status === 401 || error.status === 403 || error.status === 404
}

/** The session hook: everything above wired to state (see App.tsx header comment for the decisions behind each piece). */
export function useAppSession() {
  /* --- Auth session: restored on start, kept live via onAuthStateChange,
     and completed via the deep-link listener (see lib/auth.ts). --- */
  const [session, setSession] = useState<Session | null>(null)
  /* True until the restored session is known — without it the header
     flashes the "Sign in" pill and Profile flashes the sign-in button
     on every launch before the session lands. */
  const [sessionLoading, setSessionLoading] = useState(true)
  const [signingIn, setSigningIn] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    if (!supabaseConfigured) {
      setSessionLoading(false)
      return
    }
    let mounted = true
    /* FE-04: the client loads lazily. At startup there is only
       something to restore when a session is persisted locally — so
       without one the client is NOT fetched (zero Supabase bytes on
       first load) and the subscription below is established via
       onSupabaseReady() the moment auth is used (sign-in tap or
       deep-link callback). getSession() after load still returns the
       current session, so no auth event is missed in the gap. (The
       lazy `supabase` proxy cannot serve onAuthStateChange: it returns
       its subscription synchronously, and a proxy cannot do that —
       hence getSupabase() here.) */
    let subscription: { unsubscribe: () => void } | undefined
    const subscribe = (client: SupabaseClient) => {
      client.auth.getSession().then(({ data }) => {
        if (mounted) {
          setSession(data.session)
          setSessionLoading(false)
        }
      }).catch(() => {
        // ARCH-14: a rejection (network/storage failure) used to leave
        // sessionLoading true forever — the app looked hung on launch.
        if (mounted) setSessionLoading(false)
      })
      const {
        data: { subscription: sub },
      } = client.auth.onAuthStateChange((_event, next) => {
        if (mounted) setSession(next)
      })
      subscription = sub
    }
    let offReady: (() => void) | undefined
    if (hasStoredSession()) {
      void getSupabase()
        .then((client) => {
          if (client && mounted) subscribe(client)
        })
        .catch(() => {
          // Chunk failed to load (or client creation failed) — do not
          // leave the header/Profile stuck on loading forever.
          if (mounted) setSessionLoading(false)
        })
    } else {
      // Nothing to restore — stay signed-out until auth is used.
      setSessionLoading(false)
      offReady = onSupabaseReady((client) => {
        if (mounted) subscribe(client)
      })
    }
    let handle: PluginListenerHandle | undefined
    let cleanedUp = false
    void registerAuthListener((result) => {
      setSigningIn(false)
      // A silent result means a bare/stale callback carried no code and
      // no error — not a real failure, so show no banner for it.
      if (!result.ok && !result.silent) setAuthError(result.error ?? 'Sign-in failed.')
    }).then((h) => {
      // If cleanup already ran, the handle arrived too late — remove it
      // now instead of leaking a listener into a dead mount.
      if (cleanedUp) void h.remove()
      else handle = h
    }).catch(() => {})
    // If the user closes the Google tab themselves (back button / swipe),
    // the sign-in simply ends — clear the spinner, no error banner.
    let browserHandle: PluginListenerHandle | undefined
    void Browser.addListener('browserFinished', () => {
      setSigningIn(false)
    }).then((h) => {
      if (cleanedUp) void h.remove()
      else browserHandle = h
    }).catch(() => {})
    return () => {
      mounted = false
      cleanedUp = true
      offReady?.()
      subscription?.unsubscribe()
      void handle?.remove()
      void browserHandle?.remove()
    }
  }, [])


  const handleGoogleSignIn = useCallback(async () => {
    if (signingIn) return
    setAuthError(null)
    setSigningIn(true)
    const result = await startGoogleSignIn()
    if (!result.ok) {
      setSigningIn(false)
      setAuthError(result.error ?? 'Sign-in failed.')
    }
    // On success the browser opened; signingIn clears when the deep-link
    // callback returns (or the user taps Cancel).
  }, [signingIn])
  const onSignIn = useCallback(() => { void handleGoogleSignIn() }, [handleGoogleSignIn])

  const handleCancelSignIn = useCallback(async () => {
    await cancelGoogleSignIn()
    setSigningIn(false)
  }, [])
  const onCancelSignIn = useCallback(() => { void handleCancelSignIn() }, [handleCancelSignIn])


  /* SEC-17: signOut() RETURNS its failure as `{ error }` (it only
     throws for subscriber errors) — the old code awaited it in a
     try/catch and never read the result, so an offline sign-out
     silently left the server token alive. On failure the pending
     record is saved so the retry effect below revokes the token when
     the app is back online. The local session is still cleared
     regardless (local-first, as before). */
  const handleSignOut = useCallback(async () => {
    const client = await getSupabase().catch(() => null)
    if (!client) { setSession(null); return }
    const userId = session?.user.id
    const accessToken = session?.access_token
    let failed = false
    try {
      const { error } = await client.auth.signOut()
      if (error) failed = true
    } catch {
      failed = true
    }
    if (failed && userId && accessToken) {
      savePendingSignout({ userId, accessToken })
    }
    setSession(null)
  }, [session])
  const onSignOut = useCallback(() => { void handleSignOut() }, [handleSignOut])

  /* SEC-17 retry: runs on launch and whenever the app comes back
     online / to the foreground / into focus, until the pending
     revocation settles. Same user still in storage (the SDK keeps the
     session after a failed global sign-out): a plain signOut() —
     it refreshes the token if needed, revokes globally, and clears
     the stored session. Different user signed in, or no session
     left: revoke just the captured token via auth.admin.signOut,
     which needs no session and never touches the current one — a
     setSession() here would clobber another user's stored session.
     A failed retry keeps the record for the next trigger. Note: this
     completes a sign-out the user already asked for — after a failed
     offline sign-out the next launch signs them the rest of the way
     out instead of silently restoring the session. */
  useEffect(() => {
    let stopped = false
    const retry = async () => {
      if (stopped) return
      const pending = loadPendingSignout()
      if (!pending || !supabaseConfigured) return
      const client = await getSupabase().catch(() => null)
      if (stopped || !client) return
      // Who (if anyone) holds the stored session right now? Null =
      // getSession itself failed (e.g. offline) and the answer is
      // unknown — do NOT guess from that.
      let currentUserId: string | null | undefined
      try {
        const { data } = await client.auth.getSession()
        currentUserId = data.session?.user.id ?? null
      } catch {
        currentUserId = undefined
      }
      if (stopped) return
      if (currentUserId === pending.userId) {
        // Same user still in storage (the SDK keeps the session after
        // a failed global sign-out): a plain signOut() refreshes the
        // token if needed, revokes globally, and clears storage.
        try {
          const { error } = await client.auth.signOut()
          if (!error || isRevocationSettled(error)) clearPendingSignout()
        } catch {
          // Still failing — keep the record for the next trigger.
        }
        return
      }
      if (currentUserId) {
        // A different user is signed in: revoke just the captured
        // token via auth.admin.signOut, which needs no session and
        // never touches the current one — a setSession() here would
        // clobber another user's stored session.
        try {
          const { error } = await client.auth.admin.signOut(pending.accessToken, 'global')
          if (!error || isRevocationSettled(error)) clearPendingSignout()
        } catch {
          // Still offline (or 5xx) — keep the record for the next trigger.
        }
        return
      }
      // No session readable, and getSession may have failed only
      // because the stored token is expired AND the network is down
      // (the SDK leaves the session in storage in that case). Revoking
      // with the captured — possibly expired — access token would 401
      // and burn the record while the refresh token stays alive, so
      // wait for a later trigger instead. Only when nothing is stored
      // at all is the direct revoke the right (best-effort) move.
      if (hasStoredSession()) return
      try {
        const { error } = await client.auth.admin.signOut(pending.accessToken, 'global')
        if (!error || isRevocationSettled(error)) clearPendingSignout()
      } catch {
        // Still offline (or 5xx) — keep the record for the next trigger.
      }
    }
    void retry()
    const onOnline = () => void retry()
    const onFocus = () => void retry()
    const onVisible = () => {
      if (!document.hidden) void retry()
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      window.removeEventListener('online', onOnline)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  /* --- Display name: the username shown for the user in the league
     (header chip, Standings YOU row, leaderboard). Resolution order:
     custom name → Google account name → demo 'Momo'. The custom name
     lives in localStorage (instant, offline) and, when signed in, is
     also saved to the profiles row so it roams across devices. --- */
  const [customName, setCustomName] = useState<string | null>(() => loadLocalDisplayName())
  const displayName = resolveDisplayName(customName, session)
  /* Header chip: a custom name shows even signed out (it opens Profile,
     where sign-in lives); with no custom name and no session the chip
     stays the "Sign in" pill. */
  const headerName = customName ?? googleDisplayName(session)

  /* Stable identity key for the avatar colour: the signed-in user's
     id, else 'local:<custom name>', else the demo persona key. The
     same key feeds the header circle, the Profile circle, and the
     Standings/H2H rows, so the user is one colour everywhere. */
  const userKey = session?.user.id ?? (customName ? `local:${customName}` : DEMO_USER_NAME)

  /* On sign-in, the profiles row wins if it has a name (roams across
     devices); otherwise the local name stays. Once per user id — a
     token refresh must not re-fetch or overwrite a just-saved name. */
  const profileNameLoadedFor = useRef<string | null>(null)
  useEffect(() => {
    if (!session) {
      // Signing out resets the once-per-user guard so signing back in
      // (same or different user) refetches the name.
      profileNameLoadedFor.current = null
      return
    }
    if (!supabaseConfigured) return
    if (profileNameLoadedFor.current === session.user.id) return
    // Mark synchronously: getSession and onAuthStateChange can both fire
    // for the same sign-in, and a second fetch for the same user would
    // just repeat the same query.
    profileNameLoadedFor.current = session.user.id
    const localAtStart = loadLocalDisplayName()
    const setByAtStart = loadCustomNameSetBy()
    let mounted = true
    void loadProfileDisplayName(session.user.id).then((name) => {
      // PROD-10: the server name used to apply only when the local
      // name was unchanged during the fetch — so a stale local name
      // (demo use, another user on a shared device, or a name roamed
      // down by an earlier sign-in) shadowed the roaming name forever
      // with no retry. Now the server wins unless THIS user explicitly
      // set the local name on this device (see shouldApplyServerName).
      // The roam-down below deliberately does NOT mark the flag: a
      // server-provided name is not an explicit local choice.
      if (
        mounted &&
        name &&
        shouldApplyServerName({
          serverName: name,
          localNameAtStart: localAtStart,
          localNameNow: loadLocalDisplayName(),
          setBy: setByAtStart,
          userId: session.user.id,
        })
      ) {
        setCustomName(name)
        saveLocalDisplayName(name)
      }
    })
    return () => {
      mounted = false
    }
  }, [session])

  /* PROD-10: saving a name here is the one explicit act — record who
     set the local name, so a later sign-in can tell this choice apart
     from a stale or roamed-down name. */
  const handleSaveDisplayName = useCallback(async (name: string): Promise<{ savedToAccount: boolean }> => {
    saveLocalDisplayName(name)
    markCustomNameSetBy(session?.user.id ?? null)
    setCustomName(name)
    if (session && supabaseConfigured) {
      const ok = await saveProfileDisplayName(session.user.id, name)
      return { savedToAccount: ok }
    }
    return { savedToAccount: false }
  }, [session])

  return {
    session,
    sessionLoading,
    signingIn,
    authError,
    customName,
    displayName,
    headerName,
    userKey,
    onSignIn,
    onSignOut,
    onCancelSignIn,
    onSaveDisplayName: handleSaveDisplayName,
  }
}
