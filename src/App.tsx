// Downforce — copy of the 2026 website's design (decided 2026-12-01):
// smoked-slate #10121a + prism backdrop, F1 red #e30003, gold #ffd230
// for P1/winner only, Titillium Web Black 900 headings (italic
// headings render 700 italic — no 900 italic face exists), Titillium
// body + tabular data, carbon panels + tower rows, kerb strip under
// the header, start lights on Home, season progress bar. Tabs (website
// order): Paddock, Predict, Standings, 1v1, Weekend. Profile lives in
// the header user chip (no avatar circle); Rules in the header menu;
// Results is a sub-view from Weekend/Home. Logo + splash are FROZEN.
// All 2027 data is real; the mockups' 2026 rounds/dates/names/points
// were NOT copied.

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { PluginListenerHandle } from '@capacitor/core'
import {
  DEMO_H2H,
  DEMO_LEADERBOARD,
  DEMO_USER_NAME,
  DEMO_USER_POINTS,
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
import { supabase } from './lib/supabase'
import { Browser } from '@capacitor/browser'
import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { cancelGoogleSignIn, registerAuthListener, startGoogleSignIn } from './lib/auth'
import { checkForUpdate, downloadUpdate, type UpdateInfo } from './lib/updates'
import { useCountdown } from './lib/utils'
import { applyTheme, loadTheme, saveTheme, type Theme } from './lib/theme'
import { closeTopSheet } from './lib/useBottomSheet'
import { sessionsFor, type PredictMode } from './lib/predict'
import { AppHeader } from './components/AppHeader'
import { AvatarCircle } from './components/AvatarCircle'
import { BottomNav, type NavTab } from './components/BottomNav'
import { H2HSkeleton, PredictSkeleton, ProfileSkeleton, ResultsSkeleton, RulesSkeleton, StandingsSkeleton, WeekendSkeleton } from './components/Skeleton'
import { ScreenTitle } from './components/ScreenTitle'
import { SessionRow } from './components/SessionRow'
import { trackOutlinePath, trackOutlineViewBox } from './components/TrackOutline'
import { IconX } from './components/icons'
import type { PredictTarget } from './screens/PredictScreen'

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

/* Each lazy screen has its own designed skeleton (components/Skeleton)
   as the Suspense fallback — a tab never shows a blank page or a bare
   "Loading…" line while its chunk loads. */

/* 'rules', 'results' and 'profile' are sub-screens, not bottom-nav
   items. The bottom bar maps them to 'profile' so no nav item shows
   active while one is open. */
type Tab = NavTab | 'profile' | 'rules' | 'results'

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

  function openRules() {
    if (tab !== 'rules') setRulesFrom(tab)
    setTab('rules')
  }
  function openResults() {
    if (tab !== 'results') setResultsFrom(tab)
    setTab('results')
  }
  /* The next race is re-derived when the day changes (the app notices on
     return to foreground / focus) — it must not stay frozen at the launch
     day when the app sits open past midnight or race day. */
  const [today, setToday] = useState(() => new Date().toDateString())
  useEffect(() => {
    const refresh = () => setToday(new Date().toDateString())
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
  const upcoming = useMemo(() => nextRace(), [today])
  const gpRound = upcoming?.round ?? 1

  function goPredict(mode: PredictMode) {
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
    setTab('predict')
  }

  /* --- Theme: dark default, light via the header toggle, persisted
     in localStorage. main.tsx applies the stored value before React
     renders, so there is no flash; this state only drives the toggle
     icon and re-applies on tap. */
  const [theme, setTheme] = useState<Theme>(() => loadTheme())
  function handleToggleTheme() {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark'
      saveTheme(next)
      applyTheme(next)
      return next
    })
  }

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
    if (!supabase) {
      setSessionLoading(false)
      return
    }
    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session)
        setSessionLoading(false)
      }
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      if (mounted) setSession(next)
    })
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
    })
    // If the user closes the Google tab themselves (back button / swipe),
    // the sign-in simply ends — clear the spinner, no error banner.
    let browserHandle: PluginListenerHandle | undefined
    void Browser.addListener('browserFinished', () => {
      setSigningIn(false)
    }).then((h) => {
      if (cleanedUp) void h.remove()
      else browserHandle = h
    })
    return () => {
      mounted = false
      cleanedUp = true
      subscription.unsubscribe()
      void handle?.remove()
      void browserHandle?.remove()
    }
  }, [])

  /* Android system back button: close an open sheet first, then WebView
     history, then the Rules/Profile/Results sub-screens and the Weekend
     race detail, then exit. Registering the listener disables the OS
     default, so every branch is handled explicitly (per @capacitor/app:
     exit via App.exitApp()). Android-only; on the web there is no
     hardware back button. */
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
      if (closeTopSheet()) return
      if (canGoBack) {
        window.history.back()
        return
      }
      if (weekendRaceRef.current) {
        setWeekendRace(null)
        return
      }
      const t = tabRef.current
      if (t === 'rules') {
        setTab(rulesFromRef.current)
        return
      }
      if (t === 'results') {
        setTab(resultsFromRef.current)
        return
      }
      if (t === 'profile') {
        setTab('home')
        return
      }
      void CapacitorApp.exitApp()
    }).then((h) => {
      if (cleanedUp) void h.remove()
      else handle = h
    })
    return () => {
      cleanedUp = true
      void handle?.remove()
    }
  }, [])

  async function handleGoogleSignIn() {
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
  }

  async function handleCancelSignIn() {
    await cancelGoogleSignIn()
    setSigningIn(false)
  }

  /* --- In-app updates: checked once per launch (throttled to one check
     per day inside lib/updates.ts). The banner is dismissible and the
     check never blocks the UI or shows an error. --- */
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null)
  const [updateDismissed, setUpdateDismissed] = useState(false)
  const [checkingUpdate, setCheckingUpdate] = useState(false)
  const [manualUpdateCheckDone, setManualUpdateCheckDone] = useState(false)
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

  async function handleCheckForUpdates() {
    setCheckingUpdate(true)
    setManualUpdateCheckDone(false)
    const r = await checkForUpdate(true)
    setCheckingUpdate(false)
    setManualUpdateCheckDone(true)
    if (r.available) {
      setUpdateInfo(r)
      setUpdateDismissed(false)
    }
  }

  async function handleDownloadUpdate() {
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
  }

  async function handleSignOut() {
    if (!supabase) return
    try {
      await supabase.auth.signOut()
    } catch {
      // Sign-out is local-first; the session is cleared below regardless.
    }
    setSession(null)
  }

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
    if (!supabase) return
    if (profileNameLoadedFor.current === session.user.id) return
    // Mark synchronously: getSession and onAuthStateChange can both fire
    // for the same sign-in, and a second fetch for the same user would
    // just repeat the same query.
    profileNameLoadedFor.current = session.user.id
    const localAtStart = loadLocalDisplayName()
    let mounted = true
    void loadProfileDisplayName(session.user.id).then((name) => {
      // Only apply the server name if the user didn't save a different
      // name locally while the load was in flight — the value used to be
      // applied unconditionally, so a stale server value could overwrite
      // a just-saved name.
      if (mounted && name && loadLocalDisplayName() === localAtStart) {
        setCustomName(name)
        saveLocalDisplayName(name)
      }
    })
    return () => {
      mounted = false
    }
  }, [session])

  async function handleSaveDisplayName(name: string): Promise<{ savedToAccount: boolean }> {
    saveLocalDisplayName(name)
    setCustomName(name)
    if (session && supabase) {
      const ok = await saveProfileDisplayName(session.user.id, name)
      return { savedToAccount: ok }
    }
    return { savedToAccount: false }
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-xl pb-24 text-ink">
      <a href="#main" className="skip-link">Skip to main content</a>
      <AppHeader session={session} sessionLoading={sessionLoading} displayName={headerName} identityKey={userKey} theme={theme} onToggleTheme={handleToggleTheme} onProfile={() => setTab('profile')} onRules={openRules} />

      {updateInfo?.available && !updateDismissed && (
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-xl border border-line border-l-4 border-l-f1red bg-surface-elevated px-3 py-3 shadow-elevated" role="status" aria-live="polite">
          <div className="min-w-0 flex-1">
            <p className="font-bold text-ink">Update available — {updateInfo.version}</p>
            <p className="text-sm text-muted">A newer build is ready to download.</p>
          </div>
          <button type="button" onClick={() => void handleDownloadUpdate()} disabled={downloadingUpdate} className="press tap-target btn-primary shrink-0 px-4 disabled:opacity-60">{downloadingUpdate ? 'Opening…' : 'Download update'}</button>
          <button type="button" onClick={() => setUpdateDismissed(true)} aria-label="Dismiss update notice" className="press tap-target icon-btn flex shrink-0 items-center justify-center"><IconX /></button>
        </div>
      )}

      {/* Screens mount on first visit, then stay mounted; only the active
          one is shown. Tab switches used to unmount the screen and
          silently discard unsaved drafts (a half-built Top 10, the H2H
          duel, the weekend filter). The `hidden` class removes inactive
          screens from layout and the a11y tree; Home's countdown only
          ticks while Home is active. */}
      <main id="main" className="space-y-4 px-4 pt-4">
        <div className={tab === 'home' ? undefined : 'hidden'}>
          <HomeTab upcoming={upcoming} active={tab === 'home'} goPredict={goPredict} onResults={openResults} onRules={openRules} displayName={displayName} userKey={userKey} onStandings={() => setTab('standings')} />
        </div>
        {visited.has('predict') && (
          <div className={tab === 'predict' ? undefined : 'hidden'}>
            <Suspense fallback={<PredictSkeleton />}>
              <PredictScreen key={gpRound} race={upcoming} target={predictTarget} onTargetHandled={() => setPredictTarget(null)} />
            </Suspense>
          </div>
        )}
        {visited.has('weekend') && (
          <div className={tab === 'weekend' ? undefined : 'hidden'}>
            <Suspense fallback={<WeekendSkeleton />}>
              <WeekendScreen
                goPredict={() => goPredict('race')}
                weekendRace={weekendRace}
                onOpenRace={(r) => setWeekendRace(r)}
                onCloseRace={() => setWeekendRace(null)}
                onResults={openResults}
              />
            </Suspense>
          </div>
        )}
        {visited.has('standings') && (
          <div className={tab === 'standings' ? undefined : 'hidden'}>
            <Suspense fallback={<StandingsSkeleton />}>
              <StandingsScreen displayName={displayName} userKey={userKey} />
            </Suspense>
          </div>
        )}
        {visited.has('h2h') && (
          <div className={tab === 'h2h' ? undefined : 'hidden'}>
            <Suspense fallback={<H2HSkeleton />}>
              <H2HScreen displayName={displayName} userKey={userKey} />
            </Suspense>
          </div>
        )}
        {visited.has('results') && (
          <div className={tab === 'results' ? undefined : 'hidden'}>
            <Suspense fallback={<ResultsSkeleton />}>
              <ResultsScreen />
            </Suspense>
          </div>
        )}
        {visited.has('rules') && (
          <div className={tab === 'rules' ? undefined : 'hidden'}>
            <Suspense fallback={<RulesSkeleton />}>
              <RulesScreen onBack={() => setTab(rulesFrom)} />
            </Suspense>
          </div>
        )}
        {visited.has('profile') && (
          <div className={tab === 'profile' ? undefined : 'hidden'}>
            <Suspense fallback={<ProfileSkeleton />}>
              <ProfileTab
                session={session}
                sessionLoading={sessionLoading}
                displayName={displayName}
                identityKey={userKey}
                customName={customName}
                onSaveDisplayName={(name) => handleSaveDisplayName(name)}
                signingIn={signingIn}
                authError={authError}
                onSignIn={() => void handleGoogleSignIn()}
                onSignOut={() => void handleSignOut()}
                onCancelSignIn={() => void handleCancelSignIn()}
                updateInfo={updateInfo}
                checkingUpdate={checkingUpdate}
                manualUpdateCheckDone={manualUpdateCheckDone}
                downloadingUpdate={downloadingUpdate}
                onCheckForUpdates={() => void handleCheckForUpdates()}
                onDownloadUpdate={() => void handleDownloadUpdate()}
              />
            </Suspense>
          </div>
        )}
      </main>

      <BottomNav tab={tab === 'rules' || tab === 'results' ? 'profile' : tab} onNavigate={(t) => setTab(t)} />
    </div>
  )
}

/* --- Home (Paddock) ------------------------------------------------------
   Race-first Home: the preview's race hero (round kicker, next-race
   card with the round's ghost track outline, boxed countdown, stat
   tiles, red CTA, league snapshot) in the app's Titillium font with
   real data — then, exactly as before, the season progress bar, the
   weekend sessions and the rules link. The scoring grid was removed
   2026-12-02 (it duplicated the Rules screen). The countdown turns
   red and pulses under 2h (website Countdown). */
function weekendRange(startIso: string, endIso: string): string {
  const s = new Date(`${startIso}T12:00:00Z`)
  const e = new Date(`${endIso}T12:00:00Z`)
  const wd = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })
  const mo = (d: Date) => d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })
  const startPart = s.getUTCMonth() === e.getUTCMonth()
    ? `${wd(s)} ${s.getUTCDate()}`
    : `${wd(s)} ${s.getUTCDate()} ${mo(s)}`
  return `${startPart} – ${wd(e)} ${e.getUTCDate()} ${mo(e)} ${e.getUTCFullYear()}`
}

function HomeTab({ upcoming, active, goPredict, onResults, onRules, displayName, userKey, onStandings }: {
  upcoming: Race2027 | null
  active: boolean
  goPredict: (mode: PredictMode) => void
  onResults: () => void
  onRules: () => void
  displayName: string
  userKey: string
  onStandings: () => void
}) {
  // The countdown lives here, not in the App root: it used to re-render
  // the whole tree every second on every tab. It only ticks while Home
  // is the active tab (and pauses while the document is hidden); the
  // session rows derive their countdowns from the same tick.
  const countdown = useCountdown(upcoming?.date ?? '2027-03-14', active)
  const pad = (v: number) => String(v).padStart(2, '0')
  const sessions = upcoming ? sessionsFor(upcoming) : []
  /* Hero stats + snapshot come from the app's demo leaderboard — never
     the preview's invented numbers (Momo 168 / P3 / 38). The demo user
     is Momo; the row shows the signed-in display name, as Standings
     does. Best round is the max of the demo user's per-round scores. */
  const youRank = DEMO_LEADERBOARD.find((p) => p.name === DEMO_USER_NAME)?.rank ?? '—'
  const youRounds = DEMO_H2H[DEMO_USER_NAME]?.rounds ?? []
  const bestRound = youRounds.length > 0 ? Math.max(...youRounds) : '—'
  const ghostPath = upcoming ? trackOutlinePath(upcoming.circuit) : null
  const ghostViewBox = upcoming ? trackOutlineViewBox(upcoming.circuit) : '0 0 100 100'
  const kicker = !upcoming
    ? 'Season complete'
    : upcoming.round === 1
      ? 'Season opener · Round 1'
      : upcoming.round === RACES_2027.length
        ? `Season finale · Round ${upcoming.round}`
        : `Round ${upcoming.round}`
  const now = Date.now()
  const nextIdx = sessions.findIndex((s) => new Date(`${s.date}T23:59:59Z`).getTime() >= now)
  const isPast = (r: Race2027) => new Date(`${r.date}T23:59:59Z`).getTime() < now
  const doneCount = RACES_2027.filter(isPast).length
  /* Red pulse in the final 2h before race day (website Countdown:
     under 2h → text-primary + animate-pulse). */
  const hot = !countdown.done && countdown.d === 0 && countdown.h < 2
  return (
    <div className="space-y-4">
      <ScreenTitle>Home</ScreenTitle>
      <div>
        <p className="eyebrow">{kicker}</p>
        <section className="race-hero mt-2" aria-labelledby="next-gp-heading">
          {ghostPath && (
            <svg className="hero-track" viewBox={ghostViewBox} fill="none" aria-hidden="true">
              <path d={ghostPath} stroke="rgba(255,255,255,0.07)" strokeWidth={1.5} strokeLinejoin="round" />
            </svg>
          )}
          <div className="relative flex items-center justify-between gap-2">
            <span className="hero-eyebrow">Next race</span>
            {upcoming?.sprint && <span className="inline-flex shrink-0 items-center rounded-full bg-f1red px-2 py-0.5 text-[11px] font-bold tracking-[0.08em] text-on-accent">SPRINT</span>}
          </div>
          <h2 id="next-gp-heading" className="title relative mt-2">{upcoming ? `${upcoming.shortName} GP` : 'Season complete'}</h2>
          {upcoming && (
            <p className="hero-meta relative mt-1">
              {upcoming.circuit} · {weekendRange(upcoming.weekendStart, upcoming.weekendEnd)}
            </p>
          )}
          {upcoming ? (
            <div
              className={`count-boxes relative ${hot ? 'countdown-hot animate-pulse' : ''}`}
              role="timer"
              aria-label={countdown.done ? 'Race day' : `Next race in ${countdown.d} days, ${countdown.h} hours, ${countdown.m} minutes and ${countdown.s} seconds`}
            >
              {countdown.done ? (
                <span className="num flex-1 py-2 text-center text-[19px] font-black">RACE DAY</span>
              ) : (
                <>
                  <div className="count-box"><b>{pad(countdown.d)}</b><span>Days</span></div>
                  <div className="count-box"><b>{pad(countdown.h)}</b><span>Hrs</span></div>
                  <div className="count-box"><b>{pad(countdown.m)}</b><span>Min</span></div>
                  <div className="count-box"><b>{pad(countdown.s)}</b><span>Sec</span></div>
                </>
              )}
            </div>
          ) : (
            <p className="hero-meta relative mt-4">The 2027 season is complete — see you in 2028.</p>
          )}
        </section>
      </div>

      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Your season stats">
        <div className="rounded-md border border-line bg-surface p-3 text-center">
          <div className="num text-[19px] font-black leading-tight">{DEMO_USER_POINTS}</div>
          <div className="micro-label mt-1">Your pts</div>
        </div>
        <div className="rounded-md border border-line bg-surface p-3 text-center">
          <div className="num text-[19px] font-black leading-tight">P{youRank}</div>
          <div className="micro-label mt-1">League</div>
        </div>
        <div className="rounded-md border border-line bg-surface p-3 text-center">
          <div className="num text-[19px] font-black leading-tight">{bestRound}</div>
          <div className="micro-label mt-1">Best round</div>
        </div>
      </div>

      <button type="button" onClick={() => goPredict('race')} className="hero-cta press tap-target">
        Make your prediction
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </button>

      <section aria-labelledby="snapshot-heading">
        <div className="mb-2 flex items-baseline justify-between px-0.5">
          <h3 id="snapshot-heading" className="text-[15px] font-bold">League snapshot</h3>
          <button type="button" onClick={onStandings} className="press rounded px-2 py-3 text-[13px] font-bold text-f1red-text">Full standings</button>
        </div>
        <div className="carbon-panel divide-y divide-line overflow-hidden">
          {DEMO_LEADERBOARD.slice(0, 3).map((p) => {
            const isYou = p.name === DEMO_USER_NAME
            return (
              <div key={p.rank} className={`flex items-center gap-2.5 px-3 py-2.5 ${isYou ? 'row-next' : ''}`}>
                <span className={`num w-[22px] shrink-0 text-center text-[15px] font-black italic ${p.rank === 1 ? 'text-gold-text' : 'text-ink'}`}>{p.rank}</span>
                <AvatarCircle name={isYou ? displayName : p.name} identityKey={isYou ? userKey : p.name} size="sm" />
                <span className="truncate text-sm font-semibold">{isYou ? `${displayName} · YOU` : p.name}</span>
                <span className="num ml-auto text-[15px] font-bold">{p.points}</span>
              </div>
            )
          })}
        </div>
      </section>

      <section aria-label="Season progress">
        <div className="flex items-center justify-between">
          <span className="micro-label">Season progress</span>
          <span className="micro-label">{doneCount} / {RACES_2027.length} races</span>
        </div>
        <div className="mt-2 flex gap-1" role="img" aria-label={`${doneCount} of ${RACES_2027.length} races completed`}>
          {RACES_2027.map((r) => (
            <span
              key={r.round}
              title={r.gp}
              className={`h-2 flex-1 rounded-sm ${isPast(r) ? 'bg-f1red' : r.round === upcoming?.round ? 'animate-pulse bg-gold' : 'bg-surface-raised'}`}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="sessions-heading">
        <h3 id="sessions-heading" className="mb-3 text-base">Weekend sessions</h3>
        <ol className="space-y-2">
          {sessions.map((s, i) => (
            <SessionRow
              key={s.key}
              index={i}
              session={s}
              status={nextIdx === -1 ? 'done' : i === nextIdx ? 'next' : i < nextIdx ? 'done' : 'open'}
              onPick={goPredict}
              now={countdown.now}
            />
          ))}
        </ol>
        <p className="mt-2 text-xs leading-relaxed text-muted">Tap a session to make its pick.</p>
        <button type="button" onClick={onResults} className="press tap-target mt-1 w-full text-left text-sm font-semibold text-f1red-text">
          Results · completed rounds →
        </button>
      </section>

      {/* The "How scoring works" grid lived here (audit §2) — removed:
          it duplicated the Rules screen and pushed the primary task a
          full viewport down. One quiet link row keeps it discoverable. */}
      <button type="button" onClick={onRules} className="press tap-target flex h-12 w-full items-center text-[13px] font-semibold text-muted">
        See the full rules →
      </button>
    </div>
  )
}
