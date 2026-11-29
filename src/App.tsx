// Downforce — Gemini directions (Option A, approved 2026-11-28):
// GRID PULSE for Schedule / Results / Predict, APEX TELEMETRY for Home /
// Standings, with unified shared chrome (GP header + 5-item bottom nav).
// Spec: ~/workspace/gemini-screens-spec.md. All 2027 data is real; the
// mockups' 2026 rounds/dates/names/points were NOT copied.

import { useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { PluginListenerHandle } from '@capacitor/core'
import {
  DEMO_H2H,
  DEMO_LEADERBOARD,
  DEMO_USER_NAME,
  DRIVERS_2027,
  RACES_2027,
  driverById,
  nextRace,
  type Race2027,
} from './data/season2027'
import { store, type GpPick, type SprintPick } from './lib/store'
import {
  DISPLAY_NAME_MAX,
  googleDisplayName,
  loadLocalDisplayName,
  loadProfileDisplayName,
  resolveDisplayName,
  saveLocalDisplayName,
  saveProfileDisplayName,
} from './lib/displayName'
import { supabase, supabaseConfigured } from './lib/supabase'
import { Browser } from '@capacitor/browser'
import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { cancelGoogleSignIn, registerAuthListener, startGoogleSignIn } from './lib/auth'
import { checkForUpdate, downloadUpdate, type UpdateInfo } from './lib/updates'
import { fmtDate, move, useCountdown } from './lib/utils'
import { closeTopSheet } from './lib/useBottomSheet'
import { SCORING_ROWS } from './lib/scoring'
import { PREDICT_MODES, sessionsFor, type PredictMode } from './lib/predict'
import { AppHeader } from './components/AppHeader'
import { RulesScreen } from './components/RulesScreen'
import { BottomNav, type NavTab } from './components/BottomNav'
import { FilterChips } from './components/FilterChips'
import { LeaderCard, PlayerRow } from './components/LeaderCard'
import { Notice, SectionHead, SquareBullet } from './components/ui'
import { AddDriversList, DriverRow, DriverSelectRow, OrderedPickRow, PickSelect } from './components/DriverRow'
import { PlayerPicker } from './components/PlayerPicker'
import { RoundCard } from './components/RoundCard'
import { ScreenTitle } from './components/ScreenTitle'
import { SessionRow } from './components/SessionRow'
import { IconCheck, IconGoogleG, IconX } from './components/icons'

/* 'rules' is a sub-screen (opened from the header menu), not a bottom-nav
   item — like 'profile'. The bottom bar maps it to 'profile' so no nav
   item shows active while reading the rules. */
type Tab = NavTab | 'profile' | 'rules'

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  /* Where the Rules screen's back button returns to. */
  const [rulesFrom, setRulesFrom] = useState<Tab>('home')

  function openRules() {
    if (tab !== 'rules') setRulesFrom(tab)
    setTab('rules')
  }
  const [predictMode, setPredictMode] = useState<PredictMode>('race')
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
  const sprintRace = useMemo(
    () =>
      upcoming?.sprint
        ? upcoming
        : RACES_2027.find((r) => r.sprint && new Date(r.date) >= new Date()) ?? RACES_2027[0]!,
    [upcoming],
  )
  const gpRound = upcoming?.round ?? 1

  function goPredict(mode: PredictMode) {
    setPredictMode(mode)
    setTab('predict')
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
     history, then the Rules/Profile sub-screens, then exit. Registering
     the listener disables the OS default, so every branch is handled
     explicitly (per @capacitor/app: exit via App.exitApp()). Android-only;
     on the web there is no hardware back button. */
  const tabRef = useRef(tab)
  const rulesFromRef = useRef(rulesFrom)
  useEffect(() => {
    tabRef.current = tab
    rulesFromRef.current = rulesFrom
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
      const t = tabRef.current
      if (t === 'rules') {
        setTab(rulesFromRef.current)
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
    <div className="mx-auto min-h-dvh w-full max-w-xl bg-carbon pb-24 text-ink">
      <a href="#main" className="skip-link">Skip to main content</a>
      <AppHeader session={session} sessionLoading={sessionLoading} displayName={headerName} onProfile={() => setTab('profile')} onRules={openRules} />

      {updateInfo?.available && !updateDismissed && (
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-xl border border-line border-l-4 border-l-gold bg-surface-elevated px-3.5 py-3 shadow-elevated" role="status" aria-live="polite">
          <div className="min-w-0 flex-1">
            <p className="font-bold text-ink">Update available — {updateInfo.version}</p>
            <p className="text-sm text-muted">A newer build is ready to download.</p>
          </div>
          <button type="button" onClick={() => void handleDownloadUpdate()} disabled={downloadingUpdate} className="press tap-target btn-primary shrink-0 px-4 disabled:opacity-60">{downloadingUpdate ? 'Opening…' : 'Download update'}</button>
          <button type="button" onClick={() => setUpdateDismissed(true)} aria-label="Dismiss update notice" className="press tap-target icon-btn flex shrink-0 items-center justify-center"><IconX /></button>
        </div>
      )}

      {/* All screens stay mounted; only the active one is shown. Tab
          switches used to unmount the screen and silently discard unsaved
          drafts (a half-built Top 10, the H2H duel, the schedule filter).
          The `hidden` class removes inactive screens from layout and the
          a11y tree; Home's countdown only ticks while Home is active. */}
      <main id="main" className="space-y-4 px-4 pt-4">
        <div className={tab === 'home' ? undefined : 'hidden'}><HomeTab upcoming={upcoming} active={tab === 'home'} goPredict={goPredict} /></div>
        <div className={tab === 'schedule' ? undefined : 'hidden'}><ScheduleScreen goPredict={() => goPredict('race')} /></div>
        <div className={tab === 'results' ? undefined : 'hidden'}><ResultsScreen /></div>
        <div className={tab === 'standings' ? undefined : 'hidden'}><StandingsScreen displayName={displayName} /></div>
        <div className={tab === 'predict' ? undefined : 'hidden'}><PredictScreen key={gpRound} race={upcoming} sprintRace={sprintRace} mode={predictMode} onModeChange={setPredictMode} /></div>
        <div className={tab === 'rules' ? undefined : 'hidden'}><RulesScreen onBack={() => setTab(rulesFrom)} /></div>
        <div className={tab === 'profile' ? undefined : 'hidden'}>
          <ProfileTab
            session={session}
            sessionLoading={sessionLoading}
            displayName={displayName}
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
        </div>
      </main>

      <BottomNav tab={tab === 'rules' ? 'profile' : tab} onNavigate={(t) => setTab(t)} />
    </div>
  )
}

/* DNF exclusion (2026-11-28 rule change): Cadillac and Aston Martin
   drivers are excluded from the DNF pick — the user considers them
   guaranteed DNF points. DNF-only: Pole and Fastest Lap still offer all
   22 drivers. */
const DNF_EXCLUDED_TEAMS = ['Cadillac', 'Aston Martin']
const DNF_EXCLUDED = DRIVERS_2027.filter((d) => DNF_EXCLUDED_TEAMS.includes(d.team)).map((d) => d.id)

/* --- Home (APEX TELEMETRY) -------------------------------------------
   Flat dark hero card with red round label, gold SPRINT pill and a big
   tabular countdown with red colons; session rows below (day/date only —
   session start times do not exist in the 2027 data). The "How scoring
   works" section is preserved below, restyled to AT surfaces ("2027 at a
   glance" was removed 2026-11-28). */
function HomeTab({ upcoming, active, goPredict }: {
  upcoming: Race2027 | null
  active: boolean
  goPredict: (mode: PredictMode) => void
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
  return (
    <div className="space-y-4">
      <ScreenTitle direction="at">Home</ScreenTitle>
      <section className="panel-at rounded-2xl border border-line p-5" aria-labelledby="next-gp-heading">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold tracking-[0.14em] text-f1red-text">ROUND {upcoming?.round ?? '—'}</p>
          {upcoming?.sprint && <span className="inline-flex shrink-0 items-center rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold tracking-[0.08em] text-gold-ink">SPRINT</span>}
        </div>
        <h2 id="next-gp-heading" className="mt-3 text-[21px] leading-tight">{upcoming?.gp ?? 'Season complete'}</h2>
        <p className="mt-1 text-[13px] font-semibold tracking-[0.08em] text-muted">
          {upcoming ? `${upcoming.circuit.toUpperCase()} · ${fmtDate(upcoming.date).toUpperCase()}` : ''}
        </p>
        {upcoming?.note && <p className="mt-1.5 text-sm font-semibold text-gold">{upcoming.note}</p>}
        {upcoming ? (
          <>
            <div
              className="countdown-hero countdown-hero-sm mt-4 flex flex-wrap items-baseline justify-center gap-x-1"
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
        <div className="mt-4 flex gap-2">
          <button onClick={() => goPredict('race')} className="press tap-target btn-primary flex-1 px-4">Predict Top 10</button>
          {upcoming?.sprint && <button onClick={() => goPredict('sprint')} className="press tap-target btn-ghost-gold flex-1 px-4">Sprint Top 8</button>}
        </div>
      </section>

      <section aria-labelledby="sessions-heading">
        <h3 id="sessions-heading" className="mb-3 text-base tracking-[0.08em]">Weekend sessions</h3>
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
      </section>

      <section className="panel-at rounded-2xl border border-line p-5">
        <SectionHead>How scoring works</SectionHead>
        <div className="grid grid-cols-2 gap-2">
          {SCORING_ROWS.map((row) => (
            <div key={row.home} className="flex items-center justify-between gap-2 rounded-lg bg-surface-raised px-3 py-2.5">
              <span className="text-[13px] text-muted">{row.home}</span>
              <span className="num text-base font-bold text-gold">{row.pts}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">Sprint: +1 per exact Top 8 place, sprint pole +1 (max 9).</p>
      </section>
    </div>
  )
}

/* --- Predict (GRID PULSE) ------------------------------------------------
   One screen, 4 mode chips (decision D2) unifying the old Predict + Sprint
   tabs: Sprint Pole (single pick), Sprint (Top 8 reorder), Pole (single
   pick), Race (Top 10 reorder + Pole/Fastest Lap/DNF). The list area swaps
   per chip; each mode saves only its own fields (merged with the stored
   pick, so an unsaved edit in another mode is never persisted silently).
   Save stays disabled until the active mode's pick is complete, with the
   button label stating what is missing. */
function PredictScreen({ race, sprintRace, mode, onModeChange }: {
  race: Race2027 | null
  sprintRace: Race2027
  mode: PredictMode
  onModeChange: (m: PredictMode) => void
}) {
  const gpRound = race?.round ?? 1
  const spRound = sprintRace.round
  const [top10, setTop10] = useState<string[]>(() => store.gpPick(gpRound)?.top10 ?? [])
  const [pole, setPole] = useState<string | null>(() => store.gpPick(gpRound)?.pole ?? null)
  const [fl, setFl] = useState<string | null>(() => store.gpPick(gpRound)?.fastestLap ?? null)
  /* A stored DNF pick for an excluded team (saved under the old rules)
     is invalid: the field shows "No pick yet" and the user must pick
     again. The stored value is overwritten with null on the next save. */
  const [dnf, setDnf] = useState<string | null>(() => {
    const v = store.gpPick(gpRound)?.dnf ?? null
    return v !== null && DNF_EXCLUDED.includes(v) ? null : v
  })
  const [top8, setTop8] = useState<string[]>(() => store.sprintPick(spRound)?.top8 ?? [])
  const [sprintPole, setSprintPole] = useState<string | null>(() => store.sprintPick(spRound)?.pole ?? null)
  const [savedModes, setSavedModes] = useState<Set<PredictMode>>(() => {    const s = new Set<PredictMode>()
    const gp = store.gpPick(gpRound)
    const sp = store.sprintPick(spRound)
    if (gp && gp.top10.length === 10) s.add('race')
    if (gp && gp.pole) s.add('pole')
    if (sp && sp.top8.length === 8) s.add('sprint')
    if (sp && sp.pole) s.add('sprintPole')
    return s
  })
  const [savedFlash, setSavedFlash] = useState<PredictMode | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const remainingTop10 = DRIVERS_2027.filter((d) => !top10.includes(d.id))
  const remainingTop8 = DRIVERS_2027.filter((d) => !top8.includes(d.id))
  const activeRace = mode === 'sprintPole' || mode === 'sprint' ? sprintRace : race

  const complete =
    mode === 'sprintPole' ? sprintPole !== null
    : mode === 'sprint' ? top8.length === 8
    : mode === 'pole' ? pole !== null
    : top10.length === 10

  const saveLabel =
    mode === 'sprintPole'
      ? sprintPole ? 'Save Sprint Pole Pick' : 'Select a driver for sprint pole to save'
      : mode === 'sprint'
        ? top8.length === 8 ? 'Save Sprint Top 8' : `Add ${8 - top8.length} more driver${8 - top8.length === 1 ? '' : 's'} to save`
        : mode === 'pole'
          ? pole ? 'Save Pole Pick' : 'Select a driver for pole to save'
          : top10.length === 10 ? 'Save prediction (local demo)' : `Add ${10 - top10.length} more driver${10 - top10.length === 1 ? '' : 's'} to save`

  function save() {
    const nowIso = new Date().toISOString()
    let ok = true
    if (mode === 'sprintPole') {
      const prev = store.sprintPick(spRound)
      const pick: SprintPick = { top8: prev?.top8 ?? [], pole: sprintPole, savedAt: nowIso }
      ok = store.saveSprintPick(spRound, pick)
    } else if (mode === 'sprint') {
      const prev = store.sprintPick(spRound)
      const pick: SprintPick = { top8, pole: prev?.pole ?? null, savedAt: nowIso }
      ok = store.saveSprintPick(spRound, pick)
    } else if (mode === 'pole') {
      const prev = store.gpPick(gpRound)
      const pick: GpPick = { top10: prev?.top10 ?? [], pole, fastestLap: prev?.fastestLap ?? null, dnf: prev?.dnf ?? null, savedAt: nowIso }
      ok = store.saveGpPick(gpRound, pick)
    } else {
      const pick: GpPick = { top10, pole, fastestLap: fl, dnf, savedAt: nowIso }
      ok = store.saveGpPick(gpRound, pick)
    }
    if (!ok) {
      // Storage can fail (full / private mode) — say so instead of
      // flashing "Saved locally" for a pick that never persisted.
      setSaveError('Couldn’t save on this device — storage may be full or unavailable. Your pick is still on screen; try again.')
      return
    }
    setSaveError(null)
    setSavedModes((prev) => new Set(prev).add(mode))
    setSavedFlash(mode)
  }

  function changeMode(m: PredictMode) {
    setSavedFlash(null)
    setSaveError(null)
    onModeChange(m)
  }

  return (
    <div className="space-y-4">
      <ScreenTitle direction="gp">Predict</ScreenTitle>
      <p className="text-[15px] leading-relaxed">
        <span className="font-bold text-f1red-text">R{activeRace?.round ?? '—'}</span>{' '}
        <span className="font-semibold text-ink">{activeRace?.gp ?? 'TBD'}</span>
        <span className="text-muted"> · {activeRace ? fmtDate(activeRace.date) : ''}</span>
      </p>
      <FilterChips
        options={PREDICT_MODES.map((m) => ({
          id: m.id,
          label: m.label,
          sub: savedModes.has(m.id) ? 'Done' : 'Open',
          done: savedModes.has(m.id),
        }))}
        value={mode}
        onChange={changeMode}
        ariaLabel="Prediction mode"
      />
      {savedFlash === mode && (
        <p className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2.5 text-sm text-success" role="status">
          <IconCheck /> Saved locally — this is a demo save, not a server submission.
        </p>
      )}
      {saveError && (
        <p className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2.5 text-sm text-danger" role="alert">
          {saveError}
        </p>
      )}

      {mode === 'sprintPole' && (
        <section aria-label="Sprint pole pick">
          <p className="mb-3 text-sm leading-relaxed text-muted">Tap a driver to pick sprint pole for R{spRound} {sprintRace.gp}.</p>
          <ul className="space-y-2">
            {DRIVERS_2027.map((d) => (
              <DriverSelectRow key={d.id} driver={d} selected={sprintPole === d.id} onSelect={() => setSprintPole(d.id)} />
            ))}
          </ul>
        </section>
      )}

      {mode === 'sprint' && (
        <>
          <section className="panel-gp rounded-2xl border border-line p-5">
            <h3 className="text-base tracking-[0.08em]">Your Top 8 ({top8.length}/8)</h3>
            <div className="my-3 border-t border-line" aria-hidden="true" />
            {top8.length === 0 && <p className="text-sm text-muted">No drivers yet — pick from the list below.</p>}
            <ol className="divide-y divide-line">
              {top8.map((id, i) => {
                // A stored id that no longer exists in the data must not
                // crash the render (corrupt/hand-edited storage) — skip it.
                const d = driverById(id)
                if (!d) return null
                return (
                  <OrderedPickRow
                    key={id}
                    driver={d}
                    position={i + 1}
                    onMove={(dir) => setTop8(move(top8, i, dir))}
                    onRemove={() => setTop8(top8.filter((x) => x !== id))}
                  />
                )
              })}
            </ol>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">1 pt per exact place, +1 for sprint pole (max 9). Sprint pole is picked in the Sprint Pole mode.</p>
          </section>
          <section className="panel-gp rounded-2xl border border-line p-5">
            <h3 className="text-base tracking-[0.08em]">Add drivers</h3>
            <div className="mb-1 mt-3 border-t border-line" aria-hidden="true" />
            <AddDriversList remaining={remainingTop8} full={top8.length >= 8} onAdd={(id) => setTop8([...top8, id])} />
          </section>
        </>
      )}

      {mode === 'pole' && (
        <section aria-label="Pole position pick">
          <p className="mb-3 text-sm leading-relaxed text-muted">Tap a driver to pick pole position (Q3 winner) for R{gpRound} {race?.gp ?? 'TBD'}.</p>
          <ul className="space-y-2">
            {DRIVERS_2027.map((d) => (
              <DriverSelectRow key={d.id} driver={d} selected={pole === d.id} onSelect={() => setPole(d.id)} />
            ))}
          </ul>
        </section>
      )}

      {mode === 'race' && (
        <>
          <section className="panel-gp rounded-2xl border border-line p-5">
            <h3 className="text-base tracking-[0.08em]">Your Top 10 ({top10.length}/10)</h3>
            <div className="my-3 border-t border-line" aria-hidden="true" />
            {top10.length === 0 && <p className="text-sm text-muted">No drivers yet — pick from the list below.</p>}
            <ol className="divide-y divide-line">
              {top10.map((id, i) => {
                // See the Top 8 list above — never crash on a stored id
                // that no longer exists in the data.
                const d = driverById(id)
                if (!d) return null
                return (
                  <OrderedPickRow
                    key={id}
                    driver={d}
                    position={i + 1}
                    onMove={(dir) => setTop10(move(top10, i, dir))}
                    onRemove={() => setTop10(top10.filter((x) => x !== id))}
                  />
                )
              })}
            </ol>
          </section>
          <section className="panel-gp space-y-4 rounded-2xl border border-line p-5">
            <PickSelect label="Pole position (Q3 winner)" value={pole} onChange={setPole} />
            <PickSelect label="Fastest lap" value={fl} onChange={setFl} />
            <PickSelect label="DNF pick (will not finish)" value={dnf} onChange={setDnf} exclude={DNF_EXCLUDED} />
            <p className="text-[13px] leading-relaxed text-muted">Cadillac and Aston Martin drivers can&apos;t be picked for DNF.</p>
          </section>
          <section className="panel-gp rounded-2xl border border-line p-5">
            <h3 className="text-base tracking-[0.08em]">Add drivers</h3>
            <div className="mb-1 mt-3 border-t border-line" aria-hidden="true" />
            <AddDriversList remaining={remainingTop10} full={top10.length >= 10} onAdd={(id) => setTop10([...top10, id])} />
          </section>
        </>
      )}

      {/* Save CTA at the end of the mode content (the sticky variant
          floated over the list mid-scroll and hid content — verified
          in Phase 4 screenshots). */}
      <div className="pt-1">
        <button onClick={save} disabled={!complete} className="press tap-target btn-primary w-full px-4">
          {saveLabel}
        </button>
      </div>
    </div>
  )
}

/* --- Schedule (GRID PULSE) ------------------------------------------------
   Filter chips (Upcoming / All Rounds / Completed) + round cards on the
   lighter slate-navy GP surface; the next race gets a red border. */
type ScheduleFilter = 'upcoming' | 'all' | 'completed'

function ScheduleScreen({ goPredict }: { goPredict: () => void }) {
  const [filter, setFilter] = useState<ScheduleFilter>('upcoming')
  const [reminders, setReminders] = useState<string[]>(() => store.reminders())
  const now = Date.now()
  const isPast = (r: Race2027) => new Date(`${r.date}T23:59:59Z`).getTime() < now
  const rounds = filter === 'all' ? RACES_2027 : filter === 'upcoming' ? RACES_2027.filter((r) => !isPast(r)) : RACES_2027.filter(isPast)
  const nextRound = RACES_2027.find((r) => !isPast(r))?.round
  return (
    <div className="space-y-4">
      <ScreenTitle direction="gp">Schedule</ScreenTitle>
      <FilterChips
        options={[
          { id: 'upcoming' as const, label: 'Upcoming' },
          { id: 'all' as const, label: 'All Rounds' },
          { id: 'completed' as const, label: 'Completed' },
        ]}
        value={filter}
        onChange={setFilter}
        ariaLabel="Schedule filter"
      />
      <p className="text-[11px] font-semibold tracking-[0.14em] text-muted">SCHEDULE · 2027</p>
      <p className="text-sm leading-relaxed text-muted">Tap the bell to set a local reminder on this device.</p>
      {rounds.length === 0 ? (
        <Notice>No completed rounds yet — the 2027 season starts {fmtDate(RACES_2027[0]!.date)}. Results will appear here once racing starts.</Notice>
      ) : (
        <div className="space-y-2">
          {rounds.map((r) => (
            <RoundCard
              key={r.round}
              race={r}
              isNext={r.round === nextRound}
              reminderOn={reminders.includes(String(r.round))}
              onToggleReminder={() => setReminders(store.toggleReminder(r.round))}
            />
          ))}
        </div>
      )}
      <button onClick={goPredict} className="press tap-target btn-primary w-full px-4">Predict the next GP</button>
    </div>
  )
}

/* --- Results (GRID PULSE, new screen) --------------------------------------
   Built from the mockup's card structure; its first real state is empty —
   no 2027 results exist yet (decision D4). No demo results are shown and
   the mockup's 2026 results were not copied. */
function ResultsScreen() {
  return (
    <div className="space-y-4">
      <ScreenTitle direction="gp">Results</ScreenTitle>
      <Notice>No 2027 results yet — the season starts {fmtDate(RACES_2027[0]!.date)}. After each race, the Top 3 and your fantasy points will appear here.</Notice>
      <section className="panel-gp rounded-2xl border border-line p-5">
        <h3 className="text-base tracking-[0.08em]">What you&apos;ll see here</h3>
        <div className="my-3 border-t border-line" aria-hidden="true" />
        <ul className="space-y-3 text-[15px] leading-relaxed text-ink">
          <li className="flex gap-2.5"><SquareBullet /><span>Top 3 finishers for every Grand Prix, with pole and fastest lap.</span></li>
          <li className="flex gap-2.5"><SquareBullet /><span>Your fantasy points earned for that round.</span></li>
          <li className="flex gap-2.5"><SquareBullet /><span>Results come from the official F1 feed once racing starts.</span></li>
        </ul>
      </section>
    </div>
  )
}

/* --- Standings (APEX TELEMETRY) --------------------------------------------
   Sub-tabs (decision D6): League = the AT gold leader card + player rows
   (the app's demo leaderboard, not the mockup's 2026 players); Drivers =
   the 2027 grid with its TBD notice; Head-to-Head = the H2H duel. */
type StandingsView = 'league' | 'drivers' | 'h2h'

function StandingsScreen({ displayName }: { displayName: string }) {
  const [view, setView] = useState<StandingsView>('league')
  const leader = DEMO_LEADERBOARD[0]!
  const rest = DEMO_LEADERBOARD.slice(1)
  const gapToSecond = leader.points - DEMO_LEADERBOARD[1]!.points
  /* The demo leaderboard's "Momo" row IS the user — show their display
     name there (custom → Google → Momo) and keep the YOU tag on it.
     Other demo players keep their names. */
  const shownName = (name: string) => (name === DEMO_USER_NAME ? displayName : name)
  return (
    <div className="space-y-4">
      <ScreenTitle direction="at">Standings</ScreenTitle>
      <FilterChips
        options={[
          { id: 'league' as const, label: 'League' },
          { id: 'drivers' as const, label: 'Drivers' },
          { id: 'h2h' as const, label: 'Head-to-Head' },
        ]}
        value={view}
        onChange={setView}
        ariaLabel="Standings view"
      />
      {/* Sub-views stay mounted like the top-level tabs, so the H2H duel
          (and the Drivers scroll position) survives switching views. */}
      <div className={view === 'league' ? undefined : 'hidden'}>
        <>
          <Notice>DEMO DATA — sample players only.</Notice>
          <LeaderCard player={{ ...leader, name: shownName(leader.name) }} gapToSecond={gapToSecond} isYou={leader.name === DEMO_USER_NAME} />
          <ol className="space-y-2">
            {rest.map((p) => (
              <PlayerRow key={p.rank} player={{ ...p, name: shownName(p.name) }} leaderPoints={leader.points} isYou={p.name === DEMO_USER_NAME} />
            ))}
          </ol>
        </>
      </div>
      <div className={view === 'drivers' ? undefined : 'hidden'}>
        <>
          <Notice>TBD — the 2027 season has not started. No official results exist yet, so no standings are shown. Do not treat the driver list below as a ranking.</Notice>
          <section className="panel-at rounded-2xl border border-line p-5">
            <h3 className="text-base tracking-[0.08em]">2027 grid (alphabetical by team — not a ranking)</h3>
            <div className="my-3 border-t border-line" aria-hidden="true" />
            <div className="divide-y divide-line">
              {DRIVERS_2027.map((d, i) => (
                <div key={d.id} className="flex items-center gap-3 py-3">
                  <span className="num w-8 shrink-0 rounded-md bg-surface-raised py-1.5 text-center text-sm font-bold text-muted">{String(i + 1).padStart(2, '0')}</span>
                  <div className="min-w-0 flex-1"><DriverRow driver={d} /></div>
                  <span className="num shrink-0 text-right text-sm font-bold text-muted">TBD pts</span>
                </div>
              ))}
            </div>
          </section>
        </>
      </div>
      <div className={view === 'h2h' ? undefined : 'hidden'}><H2HTab displayName={displayName} /></div>
    </div>
  )
}

/* H2H duel, styled like the 2026 website's H2H (user's screenshot):
   two big italic name cards with a red VS between them, a WINS /
   POINTS / BEST card under each player, then one card per round —
   most recent first — "R6 · MIAMI GP" with each player's round
   score. The round winner's score is gold, the other side white;
   a tied round is white on both sides. Stats are computed live
   from the per-round demo scores: WINS is the rounds this player
   outscored the other side, POINTS the sum, BEST the best single
   round. A duel is still never against yourself (same swap logic
   as before), and the display-name mapping is untouched. */
function H2HTab({ displayName }: { displayName: string }) {
  const names = Object.keys(DEMO_H2H)
  const [a, setA] = useState(names[0]!)
  const [b, setB] = useState(names[1]!)
  /* A player can never face themselves: each picker lists every player
     except the one on the other side, and the setters swap instead of
     duplicating — if a pick would collide with the other side, the other
     side takes the displaced player. Both sides stay populated and the
     duel always compares two different players. */
  function pickA(v: string) {
    if (v === b) setB(a)
    setA(v)
  }
  function pickB(v: string) {
    if (v === a) setA(b)
    setB(v)
  }
  const shownName = (name: string) => (name === DEMO_USER_NAME ? displayName : name)
  const ra = DEMO_H2H[a]!.rounds
  const rb = DEMO_H2H[b]!.rounds
  const n = Math.min(ra.length, rb.length)
  const sum = (xs: number[]) => xs.reduce((t, x) => t + x, 0)
  const pointsA = sum(ra)
  const pointsB = sum(rb)
  const winsA = ra.slice(0, n).filter((x, i) => x > rb[i]!).length
  const winsB = rb.slice(0, n).filter((x, i) => x > ra[i]!).length
  const bestA = Math.max(...ra)
  const bestB = Math.max(...rb)
  const statsA = [ ['WINS', winsA], ['POINTS', pointsA], ['BEST', bestA] ] as const
  const statsB = [ ['WINS', winsB], ['POINTS', pointsB], ['BEST', bestB] ] as const
  /* Most recent round first, like the website: R6 at the top. */
  const rounds = RACES_2027.slice(0, n).map((r, i) => ({ race: r, sa: ra[i]!, sb: rb[i]! })).reverse()
  return (
    <div className="space-y-3">
      <Notice>DEMO DATA — sample players only.</Notice>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <PlayerPicker label="Player A" value={a} options={names.filter((x) => x !== b)} displayName={shownName} onChange={pickA} variant="hero" />
        <span className="display shrink-0 text-xl font-black italic text-f1red-text" aria-hidden="true">VS</span>
        <PlayerPicker label="Player B" value={b} options={names.filter((x) => x !== a)} displayName={shownName} onChange={pickB} variant="hero" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {([statsA, statsB] as const).map((stats, side) => (
          <div key={side} className="panel-at grid grid-cols-3 rounded-xl border border-line px-1 py-3 text-center">
            {stats.map(([label, v], j) => {
              const other = (side === 0 ? statsB : statsA)[j]![1]
              return (
                <div key={label} className={j > 0 ? 'border-l border-line' : undefined}>
                  <p className="text-[11px] font-bold tracking-[0.12em] text-muted">{label}</p>
                  <p className={`num mt-1 text-2xl font-bold ${v > other ? 'text-gold' : 'text-ink'}`}>{v}</p>
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <ol className="space-y-2">
        {rounds.map(({ race, sa, sb }) => (
          <li key={race.round} className="panel-at grid grid-cols-[auto_1fr_auto] items-center rounded-xl border border-line px-4 py-3">
            <span className={`num text-left text-2xl font-bold ${sa > sb ? 'text-gold' : 'text-ink'}`}>{sa}</span>
            <span className="text-center text-[13px] font-semibold tracking-[0.06em] text-muted">R{race.round} · {race.shortName.toUpperCase()} GP</span>
            <span className={`num text-right text-2xl font-bold ${sb > sa ? 'text-gold' : 'text-ink'}`}>{sb}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function ProfileTab({ session, sessionLoading, displayName, customName, onSaveDisplayName, signingIn, authError, onSignIn, onSignOut, onCancelSignIn, updateInfo, checkingUpdate, manualUpdateCheckDone, downloadingUpdate, onCheckForUpdates, onDownloadUpdate }: {
  session: Session | null
  sessionLoading: boolean
  displayName: string
  customName: string | null
  onSaveDisplayName: (name: string) => Promise<{ savedToAccount: boolean }>
  signingIn: boolean
  authError: string | null
  onSignIn: () => void
  onSignOut: () => void
  onCancelSignIn: () => void
  updateInfo: UpdateInfo | null
  checkingUpdate: boolean
  manualUpdateCheckDone: boolean
  downloadingUpdate: boolean
  onCheckForUpdates: () => void
  onDownloadUpdate: () => void
}) {
  const email = session?.user?.email ?? null
  /* Display name editing: inline edit mode with Save/Cancel. The input
     starts from the current name; empty (after trimming) is rejected
     inline and the old name stays. */
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [savingName, setSavingName] = useState(false)
  const [nameNote, setNameNote] = useState<string | null>(null)

  function startEditName() {
    setNameDraft(customName ?? displayName)
    setNameError(null)
    setNameNote(null)
    setEditingName(true)
  }

  async function saveName() {
    const trimmed = nameDraft.trim()
    if (!trimmed) {
      setNameError('Enter a name — it can’t be empty.')
      return
    }
    const name = trimmed.slice(0, DISPLAY_NAME_MAX)
    setSavingName(true)
    const result = await onSaveDisplayName(name)
    setSavingName(false)
    setEditingName(false)
    setNameNote(
      result.savedToAccount
        ? 'Saved to your account.'
        : session
          ? 'Saved on this device only — couldn’t reach your account.'
          : 'Saved on this device.',
    )
  }

  const statusRows: [string, string][] = [
    ['Signed in', session ? `Yes — ${email}` : 'No'],
    ['Supabase', supabaseConfigured ? 'Configured' : 'Not configured'],
    ['Picks stored', 'On this device only'],
    ['Season', '2027 · 24 rounds · 11 teams · 22 drivers'],
  ]
  return (
    <div className="space-y-4">
      <section className="carbon-panel p-5 text-center">
        <img src="icon.png" alt="Downforce logo" className="mx-auto h-20 w-20 rounded-2xl border border-line object-cover" />
        <h2 className="mt-4 text-[22px]">Your profile</h2>
        <p className="mt-1 text-[15px] leading-relaxed text-muted">Sign in to save predictions to the league, join the leaderboard and get lock reminders.</p>
        <div className="my-4 border-t border-line" aria-hidden="true" />
        {!supabaseConfigured ? (
          <>
            <button type="button" disabled className="tap-target btn-quiet w-full cursor-not-allowed px-4">Continue with Google — disabled</button>
          </>
        ) : session ? (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-gold bg-surface-raised" aria-hidden="true">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold text-2xl font-bold text-gold-ink">
                {(email ?? 'D').charAt(0).toUpperCase()}
              </span>
            </div>
            <p className="mt-3 text-base font-semibold text-ink">{email}</p>
            <p className="mt-0.5 text-sm text-muted">Signed in with Google</p>
            <button type="button" onClick={onSignOut} className="press tap-target btn-danger-outline mt-5 w-full px-4">Sign out</button>
          </>
        ) : sessionLoading ? (
          <>
            <button type="button" disabled className="tap-target btn-quiet w-full cursor-not-allowed px-4">Checking sign-in…</button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="press tap-target btn-white flex w-full items-center justify-center gap-3 px-4 disabled:opacity-60"
            >
              <IconGoogleG />
              {signingIn ? 'Opening Google sign-in…' : 'Continue with Google'}
            </button>
            {signingIn && (
              <button type="button" onClick={onCancelSignIn} className="press tap-target btn-quiet mt-2.5 w-full px-4">Cancel sign-in</button>
            )}
            {authError && (
              <p className="mt-3 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2.5 text-left text-sm text-danger" role="alert">
                Sign-in failed: {authError}
              </p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted">You will be taken to Google in your browser, then returned to the app to finish signing in.</p>
          </>
        )}
      </section>
      <section className="carbon-panel p-5" aria-labelledby="display-name-heading">
        <h3 id="display-name-heading" className="text-base tracking-[0.08em]">Display name</h3>
        <div className="my-3 border-t border-line" aria-hidden="true" />
        {editingName ? (
          <>
            <label className="field-label" htmlFor="display-name-input">Name shown in the league</label>
            <input
              id="display-name-input"
              type="text"
              value={nameDraft}
              maxLength={DISPLAY_NAME_MAX}
              autoComplete="off"
              onChange={(e) => {
                setNameDraft(e.target.value)
                setNameError(null)
              }}
              className="field-input mt-2"
              aria-invalid={nameError !== null}
              aria-describedby={nameError ? 'display-name-error' : undefined}
            />
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Max {DISPLAY_NAME_MAX} characters. {session ? 'Saved to your account.' : 'Saved on this device.'}
            </p>
            {nameError && (
              <p id="display-name-error" className="mt-2 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2.5 text-sm text-danger" role="alert">
                {nameError}
              </p>
            )}
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => void saveName()} disabled={savingName} className="press tap-target btn-primary flex-1 px-4 disabled:opacity-60">
                {savingName ? 'Saving…' : 'Save'}
              </button>
              <button type="button" onClick={() => setEditingName(false)} disabled={savingName} className="press tap-target btn-quiet flex-1 px-4 disabled:opacity-60">
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-base font-bold text-ink">{displayName}</p>
              <button type="button" onClick={startEditName} className="press tap-target btn-quiet shrink-0 px-4">Edit</button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">This is the name shown for you in the league — in the header, the standings and the leaderboard.</p>
            {nameNote && <p className="mt-2 text-sm text-muted" role="status">{nameNote}</p>}
          </>
        )}
      </section>
      <section className="carbon-panel p-5">
        <h3 className="text-base tracking-[0.08em]">Account status</h3>
        <div className="my-3 border-t border-line" aria-hidden="true" />
        <dl className="divide-y divide-line">
          {statusRows.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <dt className="shrink-0 text-sm text-muted">{label}</dt>
              <dd className="min-w-0 text-right text-sm font-semibold break-words text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="carbon-panel p-5" aria-labelledby="updates-heading">
        <h3 id="updates-heading" className="text-base tracking-[0.08em]">App updates</h3>
        <div className="my-3 border-t border-line" aria-hidden="true" />
        <p className="text-sm leading-relaxed text-muted">The app checks for new builds once a day. You can also check right now — nothing downloads without your tap.</p>
        {updateInfo?.available ? (
          <>
            <div className="mt-3"><Notice>Update available — {updateInfo.version}</Notice></div>
            <button type="button" onClick={onDownloadUpdate} disabled={downloadingUpdate} className="press tap-target btn-primary mt-3 w-full px-4 disabled:opacity-60">{downloadingUpdate ? 'Opening…' : 'Download update'}</button>
          </>
        ) : (
          manualUpdateCheckDone && <p className="mt-3 text-sm text-muted" role="status">You&apos;re up to date.</p>
        )}
        <button type="button" onClick={onCheckForUpdates} disabled={checkingUpdate} className="press tap-target btn-quiet mt-3 w-full px-4 disabled:opacity-60">
          {checkingUpdate ? 'Checking for updates…' : 'Check for updates'}
        </button>
      </section>
    </div>
  )
}
