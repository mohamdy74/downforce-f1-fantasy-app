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
import type { PluginListenerHandle } from '@capacitor/core'
import {
  RACES_2027,
  nextRace,
  type Race2027,
} from './data/season2027'
import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useAppSession } from './lib/useAppSession'
import { checkForUpdate, downloadUpdate, isNativePlatform, openInstallPermissionSettings, UpdateDownloadError, type UpdateInfo, type UpdateProgress, type UpdateStatus } from './lib/updates'
import { applyTheme, loadTheme, saveTheme, type Theme } from './lib/theme'
import { closeTopSheet } from './lib/useBottomSheet'
import { resolveBackAction } from './lib/backNav'
import { scrollToTop } from './lib/motion'
import { humanDateLabel, setServerLocks } from './lib/lock'
import { loadRaceLocks, triggerResultsSync } from './lib/league'
import { cairoTodayIso } from './lib/utils'
import type { PredictMode } from './lib/predict'
import { AppHeader } from './components/AppHeader'
import { RoundPicker } from './components/RoundPicker'
import { ErrorBoundary } from './components/ErrorBoundary'
import { BottomNav, type NavTab } from './components/BottomNav'
import { H2HSkeleton, PredictSkeleton, ProfileSkeleton, ResultsSkeleton, RulesSkeleton, StandingsSkeleton, WeekendSkeleton } from './components/Skeleton'
import { UpdatePrompt } from './components/UpdatePrompt'
import { RemindersPrompt } from './components/RemindersPrompt'
import { getGlobalRemindersChoice, registerNotificationTapListener, setGlobalRemindersChoice, setGlobalRemindersEnabled, syncUpcomingReminders } from './lib/notifications'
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
const AdminScreen = lazy(() => import('./screens/AdminScreen').then((m) => ({ default: m.AdminScreen })))

/* Prefetch runs inside App's mount effect below so it never competes with first paint. */

/* Each lazy screen has its own designed skeleton (components/Skeleton)
   as the Suspense fallback — a tab never shows a blank page or a bare
   "Loading…" line while its chunk loads. */

/* 'rules', 'results' and 'profile' are sub-screens, not bottom-nav
   items. The bottom bar maps them to 'profile' so no nav item shows
   active while one is open. */
type Tab = NavTab | 'profile' | 'rules' | 'results' | 'admin'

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
  admin: 'Admin',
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

/** Picker option text: "R1 · Bahrain GP · Sun 14 Mar — next race" (human date, Gemini fix 5). */
export function roundOptionLabel(race: Race2027, upcomingRound: number | null, todayIso: string): string {
  const base = `R${race.round} · ${race.gp} · ${humanDateLabel(race.date)}`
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

/* PROD-10 / SEC-17 pure helpers moved to lib/useAppSession with the
   hook that uses them; re-exported so the App.test.ts imports hold. */
export {
  clearPendingSignout,
  isRevocationSettled,
  loadCustomNameSetBy,
  loadPendingSignout,
  markCustomNameSetBy,
  savePendingSignout,
  shouldApplyServerName,
} from './lib/useAppSession'
export type { PendingSignout } from './lib/useAppSession'

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  /* Where the Rules / Results screens' back button returns to. */
  const [rulesFrom, setRulesFrom] = useState<Tab>('home')
  const [resultsFrom, setResultsFrom] = useState<Tab>('home')
  const [adminFrom, setAdminFrom] = useState<Tab>('home')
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
  const openAdmin = useCallback(() => {
    if (tab !== 'admin') setAdminFrom(tab)
    setTab('admin')
  }, [tab])
  const goProfile = useCallback(() => setTab('profile'), [])
  const goBackFromRules = useCallback(() => setTab(rulesFrom), [rulesFrom])
  const goBackFromResults = useCallback(() => setTab(resultsFrom), [resultsFrom])
  const goBackFromAdmin = useCallback(() => setTab(adminFrom), [adminFrom])
  /* Profile back goes home — same target as the system-back
     'back-profile' branch in resolveBackAction (no "profileFrom"
     state: the profile is always reached from the header chip). */
  const goBackFromProfile = useCallback(() => setTab('home'), [])
  const clearPredictTarget = useCallback(() => setPredictTarget(null), [])
  const handleNavigate = useCallback((t: NavTab) => setTab(t), [])
  /* The next race is re-derived when the day changes (the app notices on
     return to foreground / focus) — it must not stay frozen at the launch
     day when the app sits open past midnight or race day. */
  const [todayIso, setTodayIso] = useState(() => cairoTodayIso())
  useEffect(() => {
    const refresh = () => {
      const next = cairoTodayIso()
      setTodayIso((prev) => (prev === next ? prev : next))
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
  /* Server lock timestamps (races_2027) override the session-data
     locks per session once fetched; failure keeps the data locks.
     Stored reminder intents are scheduled here too (no prompt). */
  const [, setLocksVersion] = useState(0)
  useEffect(() => {
    let cancelled = false
    const run = () => {
      if (cancelled) return
      void triggerResultsSync()
      void import('./lib/notifications')
        .then((m) => m.reconcileReminders(RACES_2027))
        .catch(() => {})
      loadRaceLocks()
        .then((locks) => {
          if (cancelled || locks.size === 0) return
          setServerLocks(locks)
          setLocksVersion((v) => v + 1)
        })
        .catch(() => {})
    }
    const idleWindow = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof idleWindow.requestIdleCallback === 'function') {
      const id = idleWindow.requestIdleCallback(run, { timeout: 2500 })
      return () => {
        cancelled = true
        idleWindow.cancelIdleCallback?.(id)
      }
    }
    const t = window.setTimeout(run, 1200)
    return () => {
      cancelled = true
      window.clearTimeout(t)
    }
  }, [])
  useEffect(() => {
    const run = () => {
      void import('./screens/PredictScreen').catch(() => {})
      void import('./screens/WeekendScreen').catch(() => {})
    }
    const idleWindow = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof idleWindow.requestIdleCallback === 'function') {
      const id = idleWindow.requestIdleCallback(run, { timeout: 3000 })
      return () => idleWindow.cancelIdleCallback?.(id)
    }
    const t = window.setTimeout(run, 1200)
    return () => window.clearTimeout(t)
  }, [])
  const upcoming = useMemo(() => {
    void todayIso
    return nextRace()
  }, [todayIso])

  /* PROD-08: the round Predict shows. Null = follow the next race;
     a round number = that round (past rounds are read-only in
     PredictScreen via the PROD-01 lock). A Home session-row jump
     always resets to the next race. */
  const [predictRound, setPredictRound] = useState<number | null>(null)
  const predictRace = resolvePredictRace(upcoming, predictRound)
  const roundOptions = useMemo(
    () => RACES_2027.map((r) => ({ round: r.round, label: roundOptionLabel(r, upcoming?.round ?? null, todayIso) })),
    [upcoming?.round, todayIso],
  )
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
            : mode === 'bonus'
              ? { tab: 'race', section: 'bonus-section' }
              : { tab: 'race', section: 'grid-section' }
    setPredictTarget(target)
    setPredictRound(null)
    setTab('predict')
  }, [upcoming])
  /* WeekendScreen's "predict this race" jump is the same target as
     goPredict('race') — a stable wrapper, not a fresh arrow per render. */
  /* Deep-link from tapped local notifications straight to the exact round + session. */
  useEffect(() => {
    return registerNotificationTapListener((round, session) => {
      const targetRace = RACES_2027.find((r) => r.round === round)
      if (!targetRace) return
      const sprintWeekend = targetRace.sprint === true
      const target: PredictTarget =
        session === 'sprintPole'
          ? { tab: sprintWeekend ? 'sprint' : 'race', section: sprintWeekend ? 'sprint-pole-section' : 'pole-section' }
          : session === 'sprint'
            ? { tab: sprintWeekend ? 'sprint' : 'race', section: sprintWeekend ? 'sprint-grid-section' : 'grid-section' }
            : session === 'pole'
              ? { tab: 'race', section: 'pole-section' }
              : { tab: 'race', section: 'grid-section' }
      setPredictRound(round)
      setPredictTarget(target)
      setTab('predict')
    })
  }, [])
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

  /* --- In-app updates: live check on every launch so new releases pop up
     immediately on the Home screen without opening Profile. Resume checks
     use a 1-min throttle inside lib/updates.ts. --- */
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null)
  /* Track dismissal per build number so a newer release always
     re-appears even if an earlier build was dismissed. */
  const [dismissedBuild, setDismissedBuild] = useState<number | null>(null)
  const [remindersPromptOpen, setRemindersPromptOpen] = useState(() => getGlobalRemindersChoice() === 'unset')
  const [enablingReminders, setEnablingReminders] = useState(false)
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
  const [updateProgress, setUpdateProgress] = useState<UpdateProgress | null>(null)
  const [updateError, setUpdateError] = useState<string | null>(null)
  const [updateNeedsPermission, setUpdateNeedsPermission] = useState(false)
  const downloadingRef = useRef(false)

  useEffect(() => {
    let mounted = true
    const runCheck = (force: boolean) => {
      void checkForUpdate(force).then((r) => {
        if (!mounted || !r.available) return
        setUpdateInfo(r)
        setDismissedBuild((prev) => (prev !== null && r.build !== undefined && r.build > prev ? null : prev))
      })
    }
    // Force a live check on app launch so a newly published release always
    // shows the UpdatePrompt popup right away on the first screen.
    runCheck(true)
    // Silently keep upcoming 3 rounds scheduled when global reminders are ON.
    if (getGlobalRemindersChoice() === 'on') void syncUpcomingReminders(RACES_2027, 3)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') runCheck(false)
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      mounted = false
      document.removeEventListener('visibilitychange', onVisibility)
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
      setDismissedBuild(null)
    }
  }, [])
  const onCheckForUpdates = useCallback(() => { void handleCheckForUpdates() }, [handleCheckForUpdates])

  const handleDownloadUpdate = useCallback(async () => {
    if (!updateInfo?.url || downloadingRef.current) return
    downloadingRef.current = true
    setDownloadingUpdate(true)
    setUpdateError(null)
    setUpdateNeedsPermission(false)
    setUpdateProgress({ phase: 'downloading', percent: 0, downloadedBytes: 0, totalBytes: 0 })
    try {
      await downloadUpdate(updateInfo.url, updateInfo.sha256, (progress) => {
        setUpdateProgress(progress)
      })
    } catch (err) {
      if (err instanceof UpdateDownloadError && err.code === 'INSTALL_PERMISSION_REQUIRED') {
        setUpdateNeedsPermission(true)
        setUpdateError('Enable "Install unknown apps" for DOWNFORCE in Android settings, then tap Install now.')
      } else {
        setUpdateError(err instanceof Error ? err.message : 'Update failed. Please try again.')
      }
    } finally {
      downloadingRef.current = false
      setDownloadingUpdate(false)
      setUpdateProgress(null)
    }
  }, [updateInfo])
  const onDownloadUpdate = useCallback(() => { void handleDownloadUpdate() }, [handleDownloadUpdate])
  const onOpenInstallSettings = useCallback(() => { void openInstallPermissionSettings() }, [])
  const dismissUpdateBanner = useCallback(() => {
    if (!downloadingRef.current) {
      setDismissedBuild(updateInfo?.build ?? -1)
    }
  }, [updateInfo?.build])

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
  const adminFromRef = useRef(adminFrom)
  const resultsFromRef = useRef(resultsFrom)
  const weekendRaceRef = useRef(weekendRace)
  useEffect(() => {
    tabRef.current = tab
    rulesFromRef.current = rulesFrom
    adminFromRef.current = adminFrom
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
        case 'back-admin':
          setTab(adminFromRef.current)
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

  /* --- Session + display name: extracted to lib/useAppSession (ARCH):
     auth restore/subscribe, the SEC-17 sign-out retry, and the
     PROD-10 name resolution all live there now — App wires only nav,
     theme, updates and the screens. --- */
  const {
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
  } = useAppSession()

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
      <AppHeader session={session} sessionLoading={sessionLoading} displayName={headerName} identityKey={userKey} theme={theme} onToggleTheme={handleToggleTheme} onProfile={goProfile} onRules={openRules} onAdmin={openAdmin} />

      <RemindersPrompt
        open={remindersPromptOpen && !updateInfo?.available}
        busy={enablingReminders}
        onEnable={() => { void (async () => { setEnablingReminders(true); try { await setGlobalRemindersEnabled(true, RACES_2027) } finally { setEnablingReminders(false); setRemindersPromptOpen(false) } })() }}
        onDismiss={() => { setGlobalRemindersChoice('off'); setRemindersPromptOpen(false) }}
      />
      {updateInfo?.available && (
        <UpdatePrompt
          updateInfo={updateInfo}
          open={updateInfo.build !== undefined ? dismissedBuild !== updateInfo.build : dismissedBuild === null}
          downloading={downloadingUpdate}
          progress={updateProgress}
          error={updateError}
          needsPermission={updateNeedsPermission}
          onDownload={onDownloadUpdate}
          onOpenSettings={onOpenInstallSettings}
          onDismiss={dismissUpdateBanner}
        />
      )}

      {/* Screens mount on first visit, then stay mounted; only the active
          one is shown. Tab switches used to unmount the screen and
          silently discard unsaved drafts (a half-built Top 10, the H2H
          duel, the weekend filter). The `hidden` class removes inactive
          screens from layout and the a11y tree; Home's countdown only
          ticks while Home is active. */}
      {/* A11Y-07: the skip link's target must be focusable, or
          activating it scrolls without moving keyboard/SR focus. */}
      <main ref={mainRef} id="main" tabIndex={-1} className="space-y-3 px-4 pt-4">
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
                options={roundOptions}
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
              <PredictScreen race={predictRace} target={predictTarget} onTargetHandled={clearPredictTarget} onRules={openRules} />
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
              <StandingsScreen userKey={userKey} />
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
        {visited.has('admin') && (
          <div className={tab === 'admin' ? 'tab-enter' : 'hidden'}>
            <Suspense fallback={<RulesSkeleton />}>
              <AdminScreen currentUserId={session?.user.id ?? null} onBack={goBackFromAdmin} />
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

      <BottomNav tab={tab === 'rules' || tab === 'results' || tab === 'admin' ? 'profile' : tab} onNavigate={handleNavigate} />
    </div>
  )
}
