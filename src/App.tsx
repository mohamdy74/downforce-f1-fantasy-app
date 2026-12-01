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
import { supabase } from './lib/supabase'
import { Browser } from '@capacitor/browser'
import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { cancelGoogleSignIn, registerAuthListener, startGoogleSignIn } from './lib/auth'
import { checkForUpdate, downloadUpdate, type UpdateInfo } from './lib/updates'
import { fmtDate, useCountdown } from './lib/utils'
import { applyTheme, loadTheme, saveTheme, type Theme } from './lib/theme'
import { closeTopSheet } from './lib/useBottomSheet'
import { SCORING_ROWS } from './lib/scoring'
import { sessionsFor, type PredictMode } from './lib/predict'
import { AppHeader } from './components/AppHeader'
import { BottomNav, type NavTab } from './components/BottomNav'
import { SectionHead } from './components/ui'
import { H2HSkeleton, PredictSkeleton, ProfileSkeleton, ResultsSkeleton, RulesSkeleton, StandingsSkeleton, WeekendSkeleton } from './components/Skeleton'
import { ScreenTitle } from './components/ScreenTitle'
import { SessionRow } from './components/SessionRow'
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
          <HomeTab upcoming={upcoming} active={tab === 'home'} goPredict={goPredict} onResults={openResults} onRules={openRules} />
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
   Race-first Home, no marketing hero: the next GP card (round label,
   SPRINT pill, big tabular countdown with red separators, one primary
   CTA), the season progress bar (website: done red, next pulsing gold,
   upcoming dim), the weekend sessions (day/date only — session start
   times do not exist in the 2027 data), and the scoring grid. The
   countdown turns red and pulses under 2h (website Countdown). */
function HomeTab({ upcoming, active, goPredict, onResults, onRules }: {
  upcoming: Race2027 | null
  active: boolean
  goPredict: (mode: PredictMode) => void
  onResults: () => void
  onRules: () => void
}) {
  // The countdown lives here, not in the App root: it used to re-render
  // the whole tree every second on every tab. It only ticks while Home
  // is the active tab (and pauses while the document is hidden); the
  // session rows derive their countdowns from the same tick.
  const countdown = useCountdown(upcoming?.date ?? '2027-03-14', active)
  const pad = (v: number) => String(v).padStart(2, '0')
  const sessions = upcoming ? sessionsFor(upcoming) : []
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
      <section className="carbon-panel p-4" aria-labelledby="next-gp-heading">
        <div className="flex items-center justify-between gap-2">
          <p className="eyebrow">Round {upcoming?.round ?? '—'}</p>
          {upcoming?.sprint && <span className="inline-flex shrink-0 items-center rounded-full bg-f1red px-2 py-0.5 text-[11px] font-bold tracking-[0.08em] text-on-accent">SPRINT</span>}
        </div>
        <h2 id="next-gp-heading" className="mt-3 text-[21px] leading-tight">{upcoming?.gp ?? 'Season complete'}</h2>
        <p className="mt-1 text-[13px] font-semibold tracking-[0.08em] text-muted">
          {upcoming ? `${upcoming.circuit.toUpperCase()} · ${fmtDate(upcoming.date).toUpperCase()}` : ''}
        </p>
        {upcoming?.note && <p className="mt-1.5 text-sm font-semibold text-f1red-text">{upcoming.note}</p>}
        {upcoming ? (
          <>
            <div
              className={`countdown-hero countdown-hero-sm mt-4 flex flex-wrap items-baseline justify-center gap-x-1 ${hot ? 'countdown-hot animate-pulse' : ''}`}
              role="timer"
              aria-label={countdown.done ? 'Race day' : `Next race in ${countdown.d} days, ${countdown.h} hours and ${countdown.m} minutes`}
            >
              {countdown.done ? (
                <span className="cd-num">RACE DAY</span>
              ) : (
                <>
                  <span className="cd-num">{pad(countdown.d)}<span className="cd-unit">d</span></span>
                  <span className="cd-sep" aria-hidden="true">:</span>
                  <span className="cd-num">{pad(countdown.h)}<span className="cd-unit">h</span></span>
                  <span className="cd-sep" aria-hidden="true">:</span>
                  <span className="cd-num">{pad(countdown.m)}<span className="cd-unit">m</span></span>
                </>
              )}
            </div>
            <p className="mt-2 text-center text-[13px] text-muted" aria-hidden="true">
              {countdown.done ? 'Lights out — good luck!' : `+ ${pad(countdown.s)}s · live countdown`}
            </p>
          </>
        ) : (
          <p className="mt-4 text-center text-[13px] text-muted">The 2027 season is complete — see you in 2028.</p>
        )}
        {/* ONE primary CTA (audit fix): the Sprint Top 8 shortcut is
            gone — Sprint is reached from Predict's tabs. */}
        <div className="mt-4">
          <button onClick={() => goPredict('race')} className="press tap-target btn-primary w-full px-4">Predict Top 10</button>
        </div>
        <div className="mt-4 flex justify-center" aria-hidden="true">
          <div className="start-lights"><span /><span /><span /><span /><span /></div>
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

      <section className="carbon-panel p-4">
        <SectionHead>How scoring works</SectionHead>
        <div className="grid grid-cols-2 gap-2">
          {SCORING_ROWS.map((row) => (
            <div key={row.home} className="flex items-center justify-between gap-2 rounded-lg bg-surface-raised px-3 py-2">
              <span className="text-[13px] text-muted">{row.home}</span>
              <span className="num text-base font-bold text-ink">{row.pts}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">Sprint: +1 per exact Top 8 place, sprint pole +1 (max 9).</p>
        {/* Re-audit P1: Rules lived only in the ⋮ menu — a named link
            on the scoring card makes it discoverable. */}
        <button type="button" onClick={onRules} className="press tap-target mt-1 w-full text-left text-sm font-semibold text-f1red-text">
          See the full rules →
        </button>
      </section>
    </div>
  )
}
