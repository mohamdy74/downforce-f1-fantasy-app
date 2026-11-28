// Downforce — Gemini directions (Option A, approved 2026-11-28):
// GRID PULSE for Schedule / Results / Predict, APEX TELEMETRY for Home /
// Standings, with unified shared chrome (GP header + 5-item bottom nav).
// Spec: ~/workspace/gemini-screens-spec.md. All 2027 data is real; the
// mockups' 2026 rounds/dates/names/points were NOT copied.

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { PluginListenerHandle } from '@capacitor/core'
import {
  DEMO_H2H,
  DEMO_LEADERBOARD,
  DRIVERS_2027,
  RACES_2027,
  driverById,
  nextRace,
  type Race2027,
} from './data/season2027'
import { store, type GpPick, type SprintPick } from './lib/store'
import { supabase, supabaseConfigured } from './lib/supabase'
import { Browser } from '@capacitor/browser'
import { cancelGoogleSignIn, registerAuthListener, startGoogleSignIn } from './lib/auth'
import { checkForUpdate, downloadUpdate, type UpdateInfo } from './lib/updates'
import { fmtDate, move, useCountdown } from './lib/utils'
import { PREDICT_MODES, sessionsFor, type PredictMode } from './lib/predict'
import { AppHeader, DEMO_USER_NAME } from './components/AppHeader'
import { BottomNav, type NavTab } from './components/BottomNav'
import { FilterChips } from './components/FilterChips'
import { LeaderCard, PlayerRow } from './components/LeaderCard'
import { Notice, SectionHead, SquareBullet } from './components/ui'
import { AddDriversList, DriverRow, DriverSelectRow, OrderedPickRow, PickSelect } from './components/DriverRow'
import { RoundCard } from './components/RoundCard'
import { ScreenTitle } from './components/ScreenTitle'
import { SessionRow } from './components/SessionRow'
import { IconCheck, IconGoogleG, IconX } from './components/icons'

type Tab = NavTab | 'profile'

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  const [predictMode, setPredictMode] = useState<PredictMode>('race')
  const upcoming = useMemo(() => nextRace(), [])
  const sprintRace = useMemo(
    () =>
      upcoming?.sprint
        ? upcoming
        : RACES_2027.find((r) => r.sprint && new Date(r.date) >= new Date()) ?? RACES_2027[0]!,
    [upcoming],
  )
  const countdown = useCountdown(upcoming?.date ?? '2027-03-14')

  function goPredict(mode: PredictMode) {
    setPredictMode(mode)
    setTab('predict')
  }

  /* --- Auth session: restored on start, kept live via onAuthStateChange,
     and completed via the deep-link listener (see lib/auth.ts). --- */
  const [session, setSession] = useState<Session | null>(null)
  const [signingIn, setSigningIn] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase) return
    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setSession(data.session)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      if (mounted) setSession(next)
    })
    let handle: PluginListenerHandle | undefined
    void registerAuthListener((result) => {
      setSigningIn(false)
      // A silent result means a bare/stale callback carried no code and
      // no error — not a real failure, so show no banner for it.
      if (!result.ok && !result.silent) setAuthError(result.error ?? 'Sign-in failed.')
    }).then((h) => { handle = h })
    // If the user closes the Google tab themselves (back button / swipe),
    // the sign-in simply ends — clear the spinner, no error banner.
    let browserHandle: PluginListenerHandle | undefined
    void Browser.addListener('browserFinished', () => {
      setSigningIn(false)
    }).then((h) => { browserHandle = h })
    return () => {
      mounted = false
      subscription.unsubscribe()
      void handle?.remove()
      void browserHandle?.remove()
    }
  }, [])

  async function handleGoogleSignIn() {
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
    if (updateInfo?.url) await downloadUpdate(updateInfo.url)
  }

  async function handleSignOut() {
    if (!supabase) return
    await supabase.auth.signOut()
    setSession(null)
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-xl bg-carbon pb-24 text-ink">
      <a href="#main" className="skip-link">Skip to main content</a>
      <AppHeader session={session} onProfile={() => setTab('profile')} />

      {updateInfo?.available && !updateDismissed && (
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-xl border border-line border-l-4 border-l-gold bg-surface-elevated px-3.5 py-3 shadow-elevated" role="status" aria-live="polite">
          <div className="min-w-0 flex-1">
            <p className="font-bold text-ink">Update available — {updateInfo.version}</p>
            <p className="text-sm text-muted">A newer build is ready to download.</p>
          </div>
          <button type="button" onClick={() => void handleDownloadUpdate()} className="press tap-target btn-primary shrink-0 px-4">Download update</button>
          <button type="button" onClick={() => setUpdateDismissed(true)} aria-label="Dismiss update notice" className="press tap-target icon-btn flex shrink-0 items-center justify-center"><IconX /></button>
        </div>
      )}

      <main id="main" className="space-y-4 px-4 pt-4">
        {tab === 'home' && <HomeTab upcoming={upcoming} countdown={countdown} go={setTab} goPredict={goPredict} />}
        {tab === 'schedule' && <ScheduleScreen goPredict={() => goPredict('race')} />}
        {tab === 'results' && <ResultsScreen />}
        {tab === 'standings' && <StandingsScreen />}
        {tab === 'predict' && <PredictScreen race={upcoming} sprintRace={sprintRace} mode={predictMode} onModeChange={setPredictMode} />}
        {tab === 'profile' && (
          <ProfileTab
            session={session}
            signingIn={signingIn}
            authError={authError}
            onSignIn={() => void handleGoogleSignIn()}
            onSignOut={() => void handleSignOut()}
            onCancelSignIn={() => void handleCancelSignIn()}
            updateInfo={updateInfo}
            checkingUpdate={checkingUpdate}
            manualUpdateCheckDone={manualUpdateCheckDone}
            onCheckForUpdates={() => void handleCheckForUpdates()}
            onDownloadUpdate={() => void handleDownloadUpdate()}
          />
        )}
      </main>

      <footer className="px-4 pt-6 text-center text-xs leading-relaxed text-muted">
        <p>2027 season data confirmed 28 Nov 2026 · 24 rounds · 10 sprints · 22 drivers.</p>
        <p className="mt-1">Demo / local mode until Supabase is wired — see README &amp; docs/SUPABASE.md.</p>
      </footer>

      <BottomNav tab={tab} onNavigate={(t) => setTab(t)} />
    </div>
  )
}

const SCORING_ROWS: [string, string][] = [
  ['Exact Top 10', '+3'],
  ['1 place off', '+2'],
  ['2 places off', '+1'],
  ['3 places off', '−1'],
  ['4 places off', '−2'],
  ['5+ places off', '−3'],
  ['Pole position', '+3'],
  ['Fastest lap', '+3'],
  ['DNF pick', '+1'],
  ['Perfect Top 10', '+10'],
  ['Perfect weekend', '+15'],
  ['No submission', '−25'],
]

/* --- Home (APEX TELEMETRY) -------------------------------------------
   Flat dark hero card with red round label, gold SPRINT pill and a big
   tabular countdown with red colons; session rows below (day/date only —
   session start times do not exist in the 2027 data). The "2027 at a
   glance" + scoring sections are preserved below, restyled to AT surfaces. */
function HomeTab({ upcoming, countdown, go, goPredict }: {
  upcoming: Race2027 | null
  countdown: ReturnType<typeof useCountdown>
  go: (t: Tab) => void
  goPredict: (mode: PredictMode) => void
}) {
  const sprintRaces = RACES_2027.filter((r) => r.sprint)
  const pad = (v: number) => String(v).padStart(2, '0')
  const sessions = upcoming ? sessionsFor(upcoming) : []
  const now = Date.now()
  const nextIdx = sessions.findIndex((s) => new Date(`${s.date}T23:59:59Z`).getTime() >= now)
  const glanceItems: ReactNode[] = [
    <>Opener: Bahrain, Sun 14 Mar 2027 — Finale: Abu Dhabi, Sun 12 Dec 2027</>,
    <>{sprintRaces.length} sprint weekends — most ever. Sprint points pool: 360 (was 216).</>,
    <>Portugal &amp; Türkiye return; Barcelona &amp; Zandvoort out; Madrid replaces Barcelona.</>,
    <>Only rookie: Rafael Câmara (Haas). Only change vs 2026: Câmara in, Ocon out.</>,
    <>New teams on the grid: Audi &amp; Cadillac (11 teams, 22 drivers).</>,
  ]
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
        {upcoming?.middleEastContingency && <p className="mt-1 text-xs text-muted">Contingency flag: see research notes for Middle East rounds.</p>}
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
        <p className="mt-4 text-[13px] leading-relaxed text-muted">Lock deadline is enforced server-side once Supabase is wired. Until then, picks save on this device only.</p>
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
            />
          ))}
        </ol>
        <p className="mt-2 text-xs leading-relaxed text-muted">Session days only — start times are added once the official 2027 schedule publishes them. Tap a session to make its pick.</p>
      </section>

      <section className="panel-at rounded-2xl border border-line p-5">
        <SectionHead>2027 at a glance</SectionHead>
        <ul className="space-y-3 text-[15px] leading-relaxed text-ink">
          {glanceItems.map((item, i) => (
            <li key={i} className="flex gap-2.5"><SquareBullet /><span>{item}</span></li>
          ))}
        </ul>
        <button onClick={() => go('schedule')} className="press tap-target btn-quiet mt-5 w-full px-4">See full 24-round calendar</button>
      </section>

      <section className="panel-at rounded-2xl border border-line p-5">
        <SectionHead>How scoring works</SectionHead>
        <div className="grid grid-cols-2 gap-2">
          {SCORING_ROWS.map(([label, pts]) => (
            <div key={label} className="flex items-center justify-between gap-2 rounded-lg bg-surface-raised px-3 py-2.5">
              <span className="text-[13px] text-muted">{label}</span>
              <span className="num text-base font-bold text-gold">{pts}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">Sprint: +1 per exact Top 8 place, sprint pole +1 (max 9). Full rules in docs/SCORING.md.</p>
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
  const [dnf, setDnf] = useState<string | null>(() => store.gpPick(gpRound)?.dnf ?? null)
  const [top8, setTop8] = useState<string[]>(() => store.sprintPick(spRound)?.top8 ?? [])
  const [sprintPole, setSprintPole] = useState<string | null>(() => store.sprintPick(spRound)?.pole ?? null)
  const [savedModes, setSavedModes] = useState<Set<PredictMode>>(() => {
    const s = new Set<PredictMode>()
    const gp = store.gpPick(gpRound)
    const sp = store.sprintPick(spRound)
    if (gp && gp.top10.length === 10) s.add('race')
    if (gp && gp.pole) s.add('pole')
    if (sp && sp.top8.length === 8) s.add('sprint')
    if (sp && sp.pole) s.add('sprintPole')
    return s
  })
  const [savedFlash, setSavedFlash] = useState<PredictMode | null>(null)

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
    if (mode === 'sprintPole') {
      const prev = store.sprintPick(spRound)
      const pick: SprintPick = { top8: prev?.top8 ?? [], pole: sprintPole, savedAt: nowIso }
      store.saveSprintPick(spRound, pick)
    } else if (mode === 'sprint') {
      const prev = store.sprintPick(spRound)
      const pick: SprintPick = { top8, pole: prev?.pole ?? null, savedAt: nowIso }
      store.saveSprintPick(spRound, pick)
    } else if (mode === 'pole') {
      const prev = store.gpPick(gpRound)
      const pick: GpPick = { top10: prev?.top10 ?? [], pole, fastestLap: prev?.fastestLap ?? null, dnf: prev?.dnf ?? null, savedAt: nowIso }
      store.saveGpPick(gpRound, pick)
    } else {
      const pick: GpPick = { top10, pole, fastestLap: fl, dnf, savedAt: nowIso }
      store.saveGpPick(gpRound, pick)
    }
    setSavedModes((prev) => new Set(prev).add(mode))
    setSavedFlash(mode)
  }

  function changeMode(m: PredictMode) {
    setSavedFlash(null)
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
                const d = driverById(id)!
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
                const d = driverById(id)!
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
            <PickSelect label="DNF pick (will not finish)" value={dnf} onChange={setDnf} />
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
        <p className="mt-2 text-center text-xs text-muted">Server lock deadlines &amp; scoring apply once Supabase is wired (docs/SCORING.md).</p>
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
      <p className="text-sm leading-relaxed text-muted">All dates confirmed (F1/FIA, 16 Sep 2026). Tap the bell to set a local reminder on this device. Türkiye: subject to FIA homologation. Las Vegas is a Saturday race.</p>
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
          <li className="flex gap-2.5"><SquareBullet /><span>Results come from the official F1 feed via Supabase once racing starts.</span></li>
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

function StandingsScreen() {
  const [view, setView] = useState<StandingsView>('league')
  const leader = DEMO_LEADERBOARD[0]!
  const rest = DEMO_LEADERBOARD.slice(1)
  const gapToSecond = leader.points - DEMO_LEADERBOARD[1]!.points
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
      {view === 'league' && (
        <>
          <Notice>DEMO DATA — sample players only. The real leaderboard appears once Supabase is wired.</Notice>
          <LeaderCard player={leader} gapToSecond={gapToSecond} isYou={leader.name === DEMO_USER_NAME} />
          <ol className="space-y-2">
            {rest.map((p) => (
              <PlayerRow key={p.rank} player={p} leaderPoints={leader.points} isYou={p.name === DEMO_USER_NAME} />
            ))}
          </ol>
        </>
      )}
      {view === 'drivers' && (
        <>
          <Notice>TBD — the 2027 season has not started. No official results exist yet, so no standings are shown. Do not treat the driver list below as a ranking.</Notice>
          <p className="text-sm leading-relaxed text-muted">Once racing starts, official driver &amp; constructor standings will come from the F1 results feed (via Supabase sync — see docs/SUPABASE.md). GP points: 25-18-15-12-10-8-6-4-2-1. Sprint points: 8-7-6-5-4-3-2-1.</p>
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
      )}
      {view === 'h2h' && <H2HTab />}
    </div>
  )
}

function H2HTab() {
  const names = Object.keys(DEMO_H2H)
  const [a, setA] = useState(names[0]!)
  const [b, setB] = useState(names[1]!)
  const pa = DEMO_H2H[a]!
  const pb = DEMO_H2H[b]!
  const rows: [string, number, number][] = [
    ['Points', pa.points, pb.points],
    ['Round wins', pa.wins, pb.wins],
    ['Exact Top 10s', pa.exact, pb.exact],
    ['Poles called', pa.poles, pb.poles],
  ]
  return (
    <div className="space-y-4">
      <section className="panel-at rounded-2xl border border-line p-5">
        <p className="eyebrow">HEAD-TO-HEAD</p>
        <div className="my-3 border-t border-line" aria-hidden="true" />
        <Notice>DEMO DATA — sample players only.</Notice>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {([['Player A', a, setA], ['Player B', b, setB]] as const).map(([label, val, set]) => (
            <label key={label} className="block">
              <span className="field-label">{label}</span>
              <select value={val} onChange={(e) => set(e.target.value)} className="field-select press mt-2">
                {names.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          ))}
        </div>
      </section>
      <section className="panel-at rounded-2xl border border-line p-5">
        <div className="flex items-center gap-3">
          <span className="display min-w-0 flex-1 truncate text-center text-base normal-case text-ink">{a}</span>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/50 bg-gold/10 text-sm font-bold tracking-wider text-gold">VS</span>
          <span className="display min-w-0 flex-1 truncate text-center text-base normal-case text-ink">{b}</span>
        </div>
        <div className="mt-4 divide-y divide-line">
          {rows.map(([label, va, vb]) => (
            <div key={label} className="grid grid-cols-3 items-center gap-2 py-3 text-center">
              <span className={`num text-xl font-bold ${va > vb ? 'text-gold' : 'text-ink'}`}>{va}</span>
              <span className="text-sm text-muted">{label}</span>
              <span className={`num text-xl font-bold ${vb > va ? 'text-gold' : 'text-ink'}`}>{vb}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-sm text-muted">{a} leads {pa.points - pb.points >= 0 ? `by ${pa.points - pb.points}` : `— ${b} leads by ${pb.points - pa.points}`} points (demo).</p>
      </section>
    </div>
  )
}

function ProfileTab({ session, signingIn, authError, onSignIn, onSignOut, onCancelSignIn, updateInfo, checkingUpdate, manualUpdateCheckDone, onCheckForUpdates, onDownloadUpdate }: {
  session: Session | null
  signingIn: boolean
  authError: string | null
  onSignIn: () => void
  onSignOut: () => void
  onCancelSignIn: () => void
  updateInfo: UpdateInfo | null
  checkingUpdate: boolean
  manualUpdateCheckDone: boolean
  onCheckForUpdates: () => void
  onDownloadUpdate: () => void
}) {
  const email = session?.user?.email ?? null
  const statusRows: [string, string][] = [
    ['Signed in', session ? `Yes — ${email}` : 'No'],
    ['Supabase', supabaseConfigured ? 'Configured' : 'Not configured'],
    ['Picks stored', 'On this device only (localStorage)'],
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
            <p className="mt-3 text-xs leading-relaxed text-gold">Auth is not wired yet. No login is faked. Follow docs/SUPABASE.md to create the Supabase project and enable Google Auth, then set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.</p>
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
            <p className="notice mt-3 rounded-lg px-3 py-2.5 text-sm font-semibold">Update available — {updateInfo.version}</p>
            <button type="button" onClick={onDownloadUpdate} className="press tap-target btn-primary mt-3 w-full px-4">Download update</button>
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
