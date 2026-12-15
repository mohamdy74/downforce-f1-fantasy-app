// Downforce — copy of the 2026 website's design (decided 2026-12-01):
// smoked-slate #10121a + prism backdrop, F1 red #e30003, gold #ffd230
// for P1/winner only, Exo 2 Black 900 headings (true italic faces
// to 900), Rajdhani body + tabular data, carbon panels + tower rows, kerb strip under
// the header, season progress bar. Tabs (website
// order): Paddock, Predict, Standings, 1v1, Weekend. Profile lives in
// the header user chip (no avatar circle); Rules in the header menu;
// Results is a sub-view from Weekend/Home. Logo + splash are FROZEN.
// All 2027 data is real; the mockups' 2026 rounds/dates/names/points
// were NOT copied.

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import type { PluginListenerHandle } from '@capacitor/core'
import {
  DEMO_USER_NAME,
  RACES_2027,
  nextRace,
  type Race2027,
} from './data/season2027'
import {
  googleDisplayName,
  loadLocalDisplayName,
  loadProfileDisplayName,
  resolveDisplayName,
  saveLocalDisplayName,
  saveProfileDisplayName,
} from './lib/displayName'
import { getSupabase, hasStoredSession, onSupabaseReady, supabaseConfigured } from './lib/supabase'
import { Browser } from '@capacitor/browser'
import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { cancelGoogleSignIn, registerAuthListener, startGoogleSignIn } from './lib/auth'
import { checkForUpdate, downloadUpdate, isNativePlatform, type UpdateInfo, type UpdateStatus } from './lib/updates'
import { applyTheme, loadTheme, saveTheme, type Theme } from './lib/theme'
import { closeTopSheet } from './lib/useBottomSheet'
import { resolveBackAction } from './lib/backNav'
import { scrollToTop } from './lib/motion'
import type { PredictMode } from './lib/predict'
import { AppHeader } from './components/AppHeader'
import { RoundPicker } from './components/RoundPicker'
import { ErrorBoundary } from './components/ErrorBoundary'
import { BottomNav, type NavTab } from './components/BottomNav'
import { H2HSkeleton, PredictSkeleton, ProfileSkeleton, ResultsSkeleton, RulesSkeleton, StandingsSkeleton, WeekendSkeleton } from './components/Skeleton'
import { IconX } from './components/icons'
import type { PredictTarget } from './screens/PredictScreen'
import { HomeScreen } from './screens/HomeScreen'

/* Non-Home screens are code-split (React.lazy): each chunk loads on
   first visit, then the screen stays mounted so drafts survive tab
   switches (the `visited` set below gates the mount). */
const PredictScreen = lazy(() => import('./screens/PredictScreen').then((m) => ({ default: m.PredictScreen })))
const WeekendScreen = lazy(() => import('./screens/WeekendScreen').then((m) => ({ default: m.WeekendScreen })))
const StandingsScreen = lazy(() => import('./screens/StandingsScreen').then((m) => ({ default: m.StandingsScreen })))
const H2HScreen = lazy(() => import('./screens/H2HScreen').then((m) => ({ default: m.H2HScreen })))
const ResultsScreen = lazy(() => import('./screens/ResultsScreen').then((m) => ({ default: m.ResultsScreen })))
const ProfileTab = lazy(() => import('./screens/ProfileTab').then((m) => ({ default: m.ProfileTab })))
const RulesScreen = lazy(() => import('./components/RulesScreen').then((m) => ({ default: m.RulesScreen })))

/* Perf hillclimb: prefetch the two most-visited lazy screens when the
   browser is idle, so the first tab switch never waits on a chunk. */
if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
  window.requestIdleCallback(() => {
    void import('./screens/PredictScreen').catch(() => {})
    void import('./screens/WeekendScreen').catch(() => {})
  }, { timeout: 3000 })
}

/* Each lazy screen has its own designed skeleton (components/Skeleton)
   as the Suspense fallback — a tab never shows a blank page or a bare
   "Loading…" line while its chunk loads. */

/* 'rules', 'results' and 'profile' are sub-screens, not bottom-nav
   items. The bottom bar maps them to 'profile' so no nav item shows
   active while one is open. */
type Tab = NavTab | 'profile' | 'rules' | 'results'

/* A11Y-04: screen names announced (and focused) on tab change. */
const TAB_LABELS: Record<Tab, string> = {
  home: 'Home',
  predict: 'Predict',
  standings: 'Standings',
  h2h: '1 versus 1',
  weekend: 'Weekend',
  profile: 'Profile',
  rules: 'Rules',
  results: 'Results',
}

/* --- PROD-08: the Predict round picker. PredictScreen takes a single
   `race` prop and has no way to choose one itself, so the selected
   round lives here in the app root: null = follow the next race
   (the old behaviour), a round number = that round, past rounds
   included — PredictScreen already renders those read-only via the
   PROD-01 lock, showing the saved picks. --- */

/** The race Predict shows: the explicitly picked round, else the next race. */
export function resolvePredictRace(upcoming: Race2027 | null, selectedRound: number | null): Race2027 | null {
  if (selectedRound == null) return upcoming
  return RACES_2027.find((r) => r.round === selectedRound) ?? upcoming
}

/** Picker option text: "R1 · Bahrain GP · 2027-03-07 — next race". */
export function roundOptionLabel(race: Race2027, upcomingRound: number | null, todayIso: string): string {
  const base = `R${race.round} · ${race.gp} · ${race.date}`
  if (race.round === upcomingRound) return `${base} — next race`
  if (race.date <= todayIso) return `${base} — locked`
  return base
}

/** Sheet selection → predictRound: picking the upcoming round clears
    the explicit choice, so the picker keeps following the next race
    across rollovers. */
export function resolvePredictRoundSelection(round: number, upcomingRound: number | null): number | null {
  return round === upcomingRound ? null : round
}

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

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  /* Where the Rules / Results screens' back button returns to. */
  const [rulesFrom, setRulesFrom] = useState<Tab>('home')
  const [resultsFrom, setResultsFrom] = useState<Tab>('home')
  /* Weekend race-detail view (null = the list). */
  const [weekendRace, setWeekendRace] = useState<Race2027 | null>(null)
  /* Predict jump target from a Home session row (cleared on arrival). */
  const [predictTarget, setPredictTarget] = useState<PredictTarget | null>(null)
  /* Screens mount on first visit, then stay mounted (drafts survive). */
  const [visited, setVisited] = useState(() => new Set<Tab>(['home']))
  useEffect(() => {
    setVisited((prev) => {
      if (prev.has(tab)) return prev
      const next = new Set(prev)
      next.add(tab)
      return next
    })
  }, [tab])

  /* A11Y-04: a tab/screen change used to move nothing — focus stayed
     on the nav button and nothing was announced. On every tab change
     (skipping the first mount) focus moves to <main> and a polite live
     region announces the new screen, so keyboard and screen-reader
     users land on the screen they asked for. M-03: the scroll position
     resets to the top of the new screen — it used to reset only as a
     side effect of focusing <main>. */
  const mainRef = useRef<HTMLElement | null>(null)
  const [navAnnouncement, setNavAnnouncement] = useState('')
  const prevTabRef = useRef<Tab>(tab)
  useEffect(() => {
    if (prevTabRef.current === tab) return
    prevTabRef.current = tab
    setNavAnnouncement(TAB_LABELS[tab])
    scrollToTop()
    mainRef.current?.focus()
  }, [tab])

  /* FE-12: the navigators are useCallback'd so a future memo() on
     the screens actually holds — fresh arrow props on every render
     would silently void it. No user-visible change on their own. */
  const openRules = useCallback(() => {
    if (tab !== 'rules') setRulesFrom(tab)
    setTab('rules')
  }, [tab])
  const openResults = useCallback(() => {
    if (tab !== 'results') setResultsFrom(tab)
    setTab('results')
  }, [tab])
  const goProfile = useCallback(() => setTab('profile'), [])
  const goBackFromRules = useCallback(() => setTab(rulesFrom), [rulesFrom])
  const goBackFromResults = useCallback(() => setTab(resultsFrom), [resultsFrom])
  /* Profile back goes home — same target as the system-back
     'back-profile' branch in resolveBackAction (no "profileFrom"
     state: the profile is always reached from the header chip). */
  const goBackFromProfile = useCallback(() => setTab('home'), [])
  const clearPredictTarget = useCallback(() => setPredictTarget(null), [])
  const handleNavigate = useCallback((t: NavTab) => setTab(t), [])
  /* The next race is re-derived when the day changes (the app notices on
     return to foreground / focus) — it must not stay frozen at the launch
     day when the app sits open past midnight or race day. */
  const [today, setToday] = useState(() => new Date().toDateString())
  /* FE-03: mounted screens keep a render-frozen `now` (WeekendScreen
     captures Date.now() at render and never refreshes it). The day
     string alone only re-renders across midnight — this tick forces a
     re-render of the whole (unmemoized) tree on every return to
     foreground / focus, so hidden screens' dates refresh too. */
  const [visibleTick, setVisibleTick] = useState(0)
  useEffect(() => {
    const refresh = () => {
      setToday(new Date().toDateString())
      setVisibleTick((t) => t + 1)
    }
    const onVis = () => {
      if (!document.hidden) refresh()
    }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('focus', refresh)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  const upcoming = useMemo(() => nextRace(), [today, visibleTick])

  /* PROD-08: the round Predict shows. Null = follow the next race;
     a round number = that round (past rounds are read-only in
     PredictScreen via the PROD-01 lock). A Home session-row jump
     always resets to the next race. */
  const [predictRound, setPredictRound] = useState<number | null>(null)
  const predictRace = resolvePredictRace(upcoming, predictRound)
  const todayIso = new Date().toISOString().slice(0, 10)
  /* Picking the next race again clears the explicit choice so the
     picker keeps following the next race across rollovers. */
  const handlePredictRoundSelect = useCallback((round: number) => {
    setPredictRound(resolvePredictRoundSelection(round, upcoming?.round ?? null))
  }, [upcoming])

  const goPredict = useCallback((mode: PredictMode) => {
    const sprintWeekend = upcoming?.sprint === true
    const target: PredictTarget =
      mode === 'sprintPole'
        ? { tab: sprintWeekend ? 'sprint' : 'race', section: sprintWeekend ? 'sprint-pole-section' : 'pole-section' }
        : mode === 'sprint'
          ? { tab: sprintWeekend ? 'sprint' : 'race', section: sprintWeekend ? 'sprint-grid-section' : 'grid-section' }
          : mode === 'pole'
            ? { tab: 'race', section: 'pole-section' }
            : { tab: 'race', section: 'grid-section' }
    setPredictTarget(target)
    setPredictRound(null)
    setTab('predict')
  }, [upcoming])
  /* WeekendScreen's "predict this race" jump is the same target as
     goPredict('race') — a stable wrapper, not a fresh arrow per render. */
  const goPredictRace = useCallback(() => goPredict('race'), [goPredict])
  const openWeekendRace = useCallback((r: Race2027) => setWeekendRace(r), [])
  const closeWeekendRace = useCallback(() => setWeekendRace(null), [])

  /* --- Theme: dark default, light via the header toggle, persisted
     in localStorage. main.tsx applies the stored value before React
     renders, so there is no flash; this state only drives the toggle
     icon and re-applies on tap. */
  const [theme, setTheme] = useState<Theme>(() => loadTheme())
  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark'
      saveTheme(next)
      applyTheme(next)
      return next
    })
  }, [])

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

  /* Android system back button (M-06): sheet → weekend detail →
     sub-screen → WebView history → exit. The old order checked
     WebView history before the detail/sub-screens, so after the skip
     link (or the OAuth return) pushed a history entry, back removed
     the hash instead of closing the screen the user was standing in.
     Registering the listener disables the OS default, so every branch
     is handled explicitly (per @capacitor/app: exit via
     App.exitApp()). Android-only; on the web there is no hardware
     back button. */
  const tabRef = useRef(tab)
  const rulesFromRef = useRef(rulesFrom)
  const resultsFromRef = useRef(resultsFrom)
  const weekendRaceRef = useRef(weekendRace)
  useEffect(() => {
    tabRef.current = tab
    rulesFromRef.current = rulesFrom
    resultsFromRef.current = resultsFrom
    weekendRaceRef.current = weekendRace
  })
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let handle: PluginListenerHandle | undefined
    let cleanedUp = false
    void CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      const action = resolveBackAction({
        sheetOpen: closeTopSheet(),
        weekendRaceOpen: weekendRaceRef.current !== null,
        tab: tabRef.current,
        canGoBack,
      })
      switch (action) {
        case 'close-sheet':
          return
        case 'close-weekend':
          setWeekendRace(null)
          return
        case 'back-rules':
          setTab(rulesFromRef.current)
          return
        case 'back-results':
          setTab(resultsFromRef.current)
          return
        case 'back-profile':
          setTab('home')
          return
        case 'history-back':
          window.history.back()
          return
        case 'exit':
          void CapacitorApp.exitApp()
      }
    }).then((h) => {
      if (cleanedUp) void h.remove()
      else handle = h
    }).catch(() => {})
    return () => {
      cleanedUp = true
      void handle?.remove()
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

  /* --- In-app updates: checked once per launch (throttled to one check
     per day inside lib/updates.ts). The banner is dismissible and the
     check never blocks the UI or shows an error. --- */
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null)
  const [updateDismissed, setUpdateDismissed] = useState(false)
  const [checkingUpdate, setCheckingUpdate] = useState(false)
  const [manualUpdateCheckDone, setManualUpdateCheckDone] = useState(false)
  /* PROD-09: the outcome of the last manual check, so Profile can
     say "couldn't check" instead of "up to date" when the check
     failed (web, offline, bad response). */
  const [lastUpdateStatus, setLastUpdateStatus] = useState<UpdateStatus | null>(null)
  /* Download busy state: Browser.open is fire-and-forget, so without it
     a double-tap opens the browser twice. The ref guards the in-flight
     window; the timeout re-enables the button (Browser.open may never
     resolve on the web, where the tab stays open). */
  const [downloadingUpdate, setDownloadingUpdate] = useState(false)
  const downloadingRef = useRef(false)

  useEffect(() => {
    let mounted = true
    void checkForUpdate().then((r) => {
      if (mounted && r.available) setUpdateInfo(r)
    })
    return () => {
      mounted = false
    }
  }, [])

  const handleCheckForUpdates = useCallback(async () => {
    /* P3-23: the manual check is native-only — on web checkForUpdate
       would just report "check-failed", so don't even run it. */
    if (!isNativePlatform()) return
    setCheckingUpdate(true)
    setManualUpdateCheckDone(false)
    const r = await checkForUpdate(true)
    setCheckingUpdate(false)
    setManualUpdateCheckDone(true)
    setLastUpdateStatus(r.status)
    if (r.available) {
      setUpdateInfo(r)
      setUpdateDismissed(false)
    }
  }, [])
  const onCheckForUpdates = useCallback(() => { void handleCheckForUpdates() }, [handleCheckForUpdates])

  const handleDownloadUpdate = useCallback(async () => {
    if (!updateInfo?.url || downloadingRef.current) return
    downloadingRef.current = true
    setDownloadingUpdate(true)
    try {
      await downloadUpdate(updateInfo.url)
    } catch {
      // Opening the browser failed — the banner stays; the user can retry.
    } finally {
      window.setTimeout(() => {
        downloadingRef.current = false
        setDownloadingUpdate(false)
      }, 1500)
    }
  }, [updateInfo])
  const onDownloadUpdate = useCallback(() => { void handleDownloadUpdate() }, [handleDownloadUpdate])
  const dismissUpdateBanner = useCallback(() => setUpdateDismissed(true), [])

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

  return (
    <div className="mx-auto min-h-dvh w-full max-w-xl pb-24 text-ink">
      {/* M-06: the skip link used to write a history entry (href="#main")
          that the back handler then consumed — back removed the hash
          instead of closing the open screen. It now focuses <main>
          without touching history. */}
      <a
        href="#main"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault()
          mainRef.current?.focus()
        }}
      >
        Skip to main content
      </a>
      {/* A11Y-04: polite announcement of the current screen on tab change. */}
      <div aria-live="polite" role="status" className="sr-only">{navAnnouncement}</div>
      <AppHeader session={session} sessionLoading={sessionLoading} displayName={headerName} identityKey={userKey} theme={theme} onToggleTheme={handleToggleTheme} onProfile={goProfile} onRules={openRules} />

      {updateInfo?.available && !updateDismissed && (
        /* p-04: the banner used to pack headline + copy + button + icon
           into one row — at 360dp it pushed the hero below the fold on
           a launch-with-update. The copy now stacks above the actions. */
        <div className="mx-4 mt-4 rounded-lg border border-line border-l-4 border-l-f1red bg-surface-elevated px-3 py-3 shadow-elevated" role="status" aria-live="polite">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink">Update available — {updateInfo.version}</p>
              <p className="text-sm text-muted">A newer build is ready to download.</p>
            </div>
            <button type="button" onClick={dismissUpdateBanner} aria-label="Dismiss update notice" className="press tap-target icon-btn flex shrink-0 items-center justify-center"><IconX /></button>
          </div>
          <button type="button" onClick={onDownloadUpdate} disabled={downloadingUpdate} className="press tap-target btn-primary mt-3 w-full px-4">{downloadingUpdate ? 'Opening…' : 'Download update'}</button>
        </div>
      )}

      {/* Screens mount on first visit, then stay mounted; only the active
          one is shown. Tab switches used to unmount the screen and
          silently discard unsaved drafts (a half-built Top 10, the H2H
          duel, the weekend filter). The `hidden` class removes inactive
          screens from layout and the a11y tree; Home's countdown only
          ticks while Home is active. */}
      {/* A11Y-07: the skip link's target must be focusable, or
          activating it scrolls without moving keyboard/SR focus. */}
      <main ref={mainRef} id="main" tabIndex={-1} className="space-y-4 px-4 pt-4">
        {/* QA-01: the boundary wraps only the screens — a screen crash
            degrades to its fallback while the header/nav stay mounted. */}
        <ErrorBoundary>
        <div className={tab === 'home' ? 'tab-enter' : 'hidden'}>
          <HomeScreen upcoming={upcoming} active={tab === 'home'} goPredict={goPredict} onResults={openResults} onRules={openRules} />
        </div>
        {visited.has('predict') && (
          <div className={tab === 'predict' ? 'tab-enter' : 'hidden'}>
            {/* PROD-08: the round picker lives here because PredictScreen
                takes a single `race` prop and cannot choose one itself.
                Default = next race; past rounds are selectable and open
                read-only with their saved picks (PROD-01 lock). After
                the finale this is the only way back to a saved round —
                without it Predict showed only "season complete".
                M-02: the native <select> is gone — the picker is now a
                bottom sheet (RoundPicker) on the shared PlayerPicker
                pattern, so it shows the "— next race"/"— locked" copy
                and the red active state the OS dialog never did. */}
            <div className="mb-3">
              <RoundPicker
                label="Round"
                value={predictRace?.round ?? null}
                options={RACES_2027.map((r) => ({ round: r.round, label: roundOptionLabel(r, upcoming?.round ?? null, todayIso) }))}
                emptyLabel="Season complete — choose a past round"
                onChange={handlePredictRoundSelect}
              />
            </div>
            <Suspense fallback={<PredictSkeleton />}>
              {/* ARCH-15 (done 2026-12-04, P2B): the key is gone —
                  PredictScreen now syncs its own draft on a race
                  change (round-rollover effect: persists a dirty
                  draft under the old round when the store still
                  accepts it, then resets Top 10 / pole / bonuses /
                  repeat-last to the new round's stored pick). The
                  old key remounted on rollover and discarded an
                  unsaved draft with no warning. */}
              <PredictScreen race={predictRace} target={predictTarget} onTargetHandled={clearPredictTarget} />
            </Suspense>
          </div>
        )}
        {visited.has('weekend') && (
          <div className={tab === 'weekend' ? 'tab-enter' : 'hidden'}>
            <Suspense fallback={<WeekendSkeleton />}>
              <WeekendScreen
                goPredict={goPredictRace}
                weekendRace={weekendRace}
                onOpenRace={openWeekendRace}
                onCloseRace={closeWeekendRace}
                onResults={openResults}
              />
            </Suspense>
          </div>
        )}
        {visited.has('standings') && (
          <div className={tab === 'standings' ? 'tab-enter' : 'hidden'}>
            <Suspense fallback={<StandingsSkeleton />}>
              <StandingsScreen displayName={displayName} userKey={userKey} />
            </Suspense>
          </div>
        )}
        {visited.has('h2h') && (
          <div className={tab === 'h2h' ? 'tab-enter' : 'hidden'}>
            <Suspense fallback={<H2HSkeleton />}>
              <H2HScreen displayName={displayName} userKey={userKey} />
            </Suspense>
          </div>
        )}
        {visited.has('results') && (
          <div className={tab === 'results' ? 'tab-enter' : 'hidden'}>
            <Suspense fallback={<ResultsSkeleton />}>
              <ResultsScreen onBack={goBackFromResults} />
            </Suspense>
          </div>
        )}
        {visited.has('rules') && (
          <div className={tab === 'rules' ? 'tab-enter' : 'hidden'}>
            <Suspense fallback={<RulesSkeleton />}>
              <RulesScreen onBack={goBackFromRules} />
            </Suspense>
          </div>
        )}
        {visited.has('profile') && (
          <div className={tab === 'profile' ? 'tab-enter' : 'hidden'}>
            <Suspense fallback={<ProfileSkeleton />}>
              <ProfileTab
                session={session}
                sessionLoading={sessionLoading}
                displayName={displayName}
                identityKey={userKey}
                customName={customName}
                onSaveDisplayName={handleSaveDisplayName}
                signingIn={signingIn}
                authError={authError}
                onSignIn={onSignIn}
                onSignOut={onSignOut}
                onCancelSignIn={onCancelSignIn}
                updateInfo={updateInfo}
                lastUpdateStatus={lastUpdateStatus}
                checkingUpdate={checkingUpdate}
                manualUpdateCheckDone={manualUpdateCheckDone}
                downloadingUpdate={downloadingUpdate}
                onCheckForUpdates={onCheckForUpdates}
                onDownloadUpdate={onDownloadUpdate}
                onBack={goBackFromProfile}
              />
            </Suspense>
          </div>
        )}
        </ErrorBoundary>
      </main>

      <BottomNav tab={tab === 'rules' || tab === 'results' ? 'profile' : tab} onNavigate={handleNavigate} />
    </div>
  )
}
