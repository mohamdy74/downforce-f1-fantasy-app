import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { PluginListenerHandle } from '@capacitor/core'
import {
  DEMO_H2H,
  DEMO_LEADERBOARD,
  DRIVERS_2027,
  RACES_2027,
  TEAM_COLORS,
  driverById,
  nextRace,
  type Driver2027,
  type Race2027,
} from './data/season2027'
import { store, type GpPick, type SprintPick } from './lib/store'
import { supabase, supabaseConfigured } from './lib/supabase'
import { Browser } from '@capacitor/browser'
import { cancelGoogleSignIn, registerAuthListener, startGoogleSignIn } from './lib/auth'
import { checkForUpdate, downloadUpdate, type UpdateInfo } from './lib/updates'

type Tab = 'home' | 'predict' | 'sprint' | 'standings' | 'leaderboard' | 'h2h' | 'calendar' | 'profile'

const TABS: { id: Tab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'predict', label: 'Predict' },
  { id: 'sprint', label: 'Sprint' },
  { id: 'standings', label: 'Standings' },
  { id: 'leaderboard', label: 'League' },
  { id: 'h2h', label: 'H2H' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'profile', label: 'Profile' },
]

/* --- Inline SVG icons (one consistent 2px-stroke outline family, 20px).
   No emoji as structural icons. Decorative icons are aria-hidden. --- */
function Svg({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : true}
      aria-label={label}
      focusable="false"
    >
      {children}
    </svg>
  )
}
const IconBell = () => (
  <Svg>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </Svg>
)
const IconCheck = () => (
  <Svg>
    <path d="M20 6 9 17l-5-5" />
  </Svg>
)
const IconPlus = () => (
  <Svg>
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </Svg>
)
const IconChevronUp = () => (
  <Svg>
    <path d="m18 15-6-6-6 6" />
  </Svg>
)
const IconChevronDown = () => (
  <Svg>
    <path d="m6 9 6 6 6-6" />
  </Svg>
)
const IconX = () => (
  <Svg>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </Svg>
)
/** Google "G" mark (single-colour, official shape) for the sign-in button. */
const IconGoogleG = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="#4285f4" aria-hidden="true" focusable="false">
    <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
  </svg>
)

function fmtDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  })
}

function useCountdown(targetIso: string) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const diff = Math.max(0, new Date(`${targetIso}T12:00:00Z`).getTime() - now)
  const d = Math.floor(diff / 86400000)
  const h = Math.floor((diff % 86400000) / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  const s = Math.floor((diff % 60000) / 1000)
  return { d, h, m, s, done: diff <= 0 }
}

/** Driver row with the team-colour bar from the mockups. */
function DriverRow({ driver, right }: { driver: Driver2027; right?: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center gap-3 py-2" style={{ borderLeft: `4px solid ${TEAM_COLORS[driver.team] ?? '#888'}`, paddingLeft: 12 }}>
      <span className="num w-9 shrink-0 text-lg font-bold text-gold">#{driver.number}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold text-ink">{driver.name}{driver.rookie ? ' · Rookie' : ''}</div>
        <div className="text-sm text-muted">{driver.team} · {driver.powerUnit}</div>
        {driver.numberNote && <div className="text-xs text-gold">{driver.numberNote}</div>}
      </div>
      {right}
    </div>
  )
}

/** One row of an ordered Top 10 / Top 8 list, with 48dp reorder controls. */
function OrderedPickRow({ driver, position, onMove, onRemove }: {
  driver: Driver2027
  position: number
  onMove: (dir: -1 | 1) => void
  onRemove: () => void
}) {
  return (
    <li className="flex items-center gap-2 py-1">
      <span className="num w-8 shrink-0 text-center text-xl font-bold text-ink">{position}</span>
      <div className="min-w-0 flex-1"><DriverRow driver={driver} /></div>
      <div className="flex shrink-0 gap-1">
        <button type="button" aria-label={`Move ${driver.name} up`} onClick={() => onMove(-1)} className="press tap-target flex items-center justify-center rounded-md bg-white/10 text-ink">
          <IconChevronUp />
        </button>
        <button type="button" aria-label={`Move ${driver.name} down`} onClick={() => onMove(1)} className="press tap-target flex items-center justify-center rounded-md bg-white/10 text-ink">
          <IconChevronDown />
        </button>
        <button type="button" aria-label={`Remove ${driver.name}`} onClick={onRemove} className="press tap-target flex items-center justify-center rounded-md bg-white/10 text-danger">
          <IconX />
        </button>
      </div>
    </li>
  )
}

function PickSelect({ label, value, onChange, exclude = [] }: {
  label: string; value: string | null; onChange: (v: string | null) => void; exclude?: string[]
}) {
  return (
    <label className="block">
      <span className="display text-sm text-ink">{label}</span>
      <select
        className="press mt-2 min-h-12 w-full rounded-md border border-line bg-carbon-pop px-3 py-3 text-ink"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
      >
        <option value="">— No pick yet —</option>
        {DRIVERS_2027.filter((d) => !exclude.includes(d.id)).map((d) => (
          <option key={d.id} value={d.id}>#{d.number} {d.name} — {d.team}</option>
        ))}
      </select>
    </label>
  )
}

function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir
  if (j < 0 || j >= arr.length) return arr
  const next = [...arr]
  const [item] = next.splice(i, 1)
  next.splice(j, 0, item!)
  return next
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  const upcoming = useMemo(() => nextRace(), [])
  const countdown = useCountdown(upcoming?.date ?? '2027-03-14')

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
      <header className="sticky top-0 z-10 border-b border-line bg-carbon/95 backdrop-blur">
        <div className="flex items-center gap-3 px-4 py-3">
          <img src="icon.png" alt="Downforce logo — black D with red speed lines" className="h-11 w-11 rounded-lg object-cover" />
          <div className="flex-1">
            <h1 className="text-xl leading-none">Downforce</h1>
            <p className="text-xs tracking-widest text-muted">2027 F1 FANTASY · PREDICTION LEAGUE</p>
          </div>
          <div className="flex gap-1" aria-label="Start lights">
            {[0, 1, 2, 3, 4].map((i) => <span key={i} className={`start-light ${i < 3 ? '' : 'off'}`} />)}
          </div>
        </div>
        <div className="kerb mx-4" />
        <nav className="flex gap-2 overflow-x-auto px-2 py-2" aria-label="Sections">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}
              className={`press tap-target shrink-0 rounded-full px-4 text-sm font-semibold ${tab === t.id ? 'bg-f1red text-on-accent' : 'bg-white/5 text-muted'}`}>
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {updateInfo?.available && !updateDismissed && (
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-md border border-gold bg-gold/10 px-3 py-3" role="status" aria-live="polite">
          <div className="min-w-0 flex-1">
            <p className="font-bold text-ink">Update available — {updateInfo.version}</p>
            <p className="text-sm text-muted">A newer build is ready to download.</p>
          </div>
          <button type="button" onClick={() => void handleDownloadUpdate()} className="press tap-target shrink-0 rounded-md bg-f1red px-4 font-bold text-on-accent">Download update</button>
          <button type="button" onClick={() => setUpdateDismissed(true)} aria-label="Dismiss update notice" className="press tap-target flex shrink-0 items-center justify-center rounded-md bg-white/5 text-muted"><IconX /></button>
        </div>
      )}

      <main className="px-4 pt-4">
        {tab === 'home' && <HomeTab upcoming={upcoming} countdown={countdown} go={setTab} />}
        {tab === 'predict' && <PredictTab race={upcoming} />}
        {tab === 'sprint' && <SprintTab race={upcoming} />}
        {tab === 'standings' && <StandingsTab />}
        {tab === 'leaderboard' && <LeaderboardTab />}
        {tab === 'h2h' && <H2HTab />}
        {tab === 'calendar' && <CalendarTab goPredict={() => setTab('predict')} />}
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

      <footer className="px-4 pt-6 text-center text-xs text-muted">
        <p>2027 season data confirmed 28 Nov 2026 · 24 rounds · 10 sprints · 22 drivers.</p>
        <p className="mt-1">Demo / local mode until Supabase is wired — see README &amp; docs/SUPABASE.md.</p>
      </footer>
    </div>
  )
}

function HomeTab({ upcoming, countdown, go }: {
  upcoming: Race2027 | null
  countdown: ReturnType<typeof useCountdown>
  go: (t: Tab) => void
}) {
  const sprintRaces = RACES_2027.filter((r) => r.sprint)
  const pad = (v: number) => String(v).padStart(2, '0')
  return (
    <div className="space-y-4">
      {/* GRID PULSE hero: next GP + one huge countdown line. */}
      <section className="carbon-panel p-4" aria-labelledby="next-gp-heading">
        <p className="text-xs tracking-widest text-gold">NEXT UP · ROUND {upcoming?.round ?? '—'} {upcoming?.sprint ? '· SPRINT WEEKEND' : ''}</p>
        <h2 id="next-gp-heading" className="mt-2 text-2xl">{upcoming?.gp ?? 'Season complete'}</h2>
        <p className="text-muted">{upcoming ? `${upcoming.circuit}, ${upcoming.country} · ${fmtDate(upcoming.date)}` : ''}</p>
        {upcoming?.note && <p className="mt-1 text-sm text-gold">{upcoming.note}</p>}
        {upcoming?.middleEastContingency && <p className="mt-1 text-xs text-muted">Contingency flag: see research notes for Middle East rounds.</p>}
        <div
          className="countdown-hero mt-4 flex flex-wrap items-baseline justify-center gap-x-1"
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
        <p className="mt-2 text-center text-sm text-muted" aria-hidden="true">
          {countdown.done ? 'Lights out — good luck!' : `+ ${pad(countdown.s)}s · live countdown`}
        </p>
        <div className="kerb my-4" />
        <p className="text-xs text-muted">Lock deadline is enforced server-side once Supabase is wired. Until then, picks save on this device only.</p>
        <div className="mt-4 flex gap-2">
          <button onClick={() => go('predict')} className="press tap-target flex-1 rounded-md bg-f1red px-4 font-bold text-on-accent">Predict GP Top 10</button>
          {upcoming?.sprint && <button onClick={() => go('sprint')} className="press tap-target flex-1 rounded-md border border-gold px-4 font-bold text-gold">Sprint Top 8</button>}
        </div>
      </section>

      <section className="carbon-panel p-4">
        <h2 className="text-lg">2027 at a glance</h2>
        <div className="kerb my-2" />
        <ul className="space-y-2 text-sm">
          <li>· Opener: Bahrain, Sun 14 Mar 2027 — Finale: Abu Dhabi, Sun 12 Dec 2027</li>
          <li>· {sprintRaces.length} sprint weekends — most ever. Sprint points pool: 360 (was 216).</li>
          <li>· Portugal &amp; Türkiye return; Barcelona &amp; Zandvoort out; Madrid replaces Barcelona.</li>
          <li>· Only rookie: Rafael Câmara (Haas). Only change vs 2026: Câmara in, Ocon out.</li>
          <li>· New teams on the grid: Audi &amp; Cadillac (11 teams, 22 drivers).</li>
        </ul>
        <button onClick={() => go('calendar')} className="press tap-target mt-4 w-full rounded-md bg-white/5 px-4 font-semibold text-ink">See full 24-round calendar</button>
      </section>

      <section className="carbon-panel p-4">
        <h2 className="text-lg">How scoring works</h2>
        <div className="kerb my-2" />
        <p className="text-sm text-muted">Top 10: exact +3, 1 off +2, 2 off +1, 3 off −1, 4 off −2, 5+ off −3. Pole +3 · Fastest lap +3 · DNF +1. Perfect Top 10 +10 · Perfect weekend +15. No submission −25. Sprint: +1 per exact Top 8 place, sprint pole +1 (max 9). Full rules in docs/SCORING.md.</p>
      </section>
    </div>
  )
}

function PredictTab({ race }: { race: Race2027 | null }) {
  const round = race?.round ?? 1
  const [top10, setTop10] = useState<string[]>(() => store.gpPick(round)?.top10 ?? [])
  const [pole, setPole] = useState<string | null>(() => store.gpPick(round)?.pole ?? null)
  const [fl, setFl] = useState<string | null>(() => store.gpPick(round)?.fastestLap ?? null)
  const [dnf, setDnf] = useState<string | null>(() => store.gpPick(round)?.dnf ?? null)
  const [saved, setSaved] = useState(false)
  const remaining = DRIVERS_2027.filter((d) => !top10.includes(d.id))

  function save() {
    const pick: GpPick = { top10, pole, fastestLap: fl, dnf, savedAt: new Date().toISOString() }
    store.saveGpPick(round, pick)
    setSaved(true)
  }

  return (
    <div className="space-y-4">
      <section className="carbon-panel p-4">
        <p className="text-xs tracking-widest text-gold">PREDICT · R{round} {race?.gp ?? 'TBD'}</p>
        <h2 className="mt-1 text-xl">Predict GP — {race?.gp ?? 'TBD'}</h2>
        <p className="text-sm text-muted">Round {round} · {race ? fmtDate(race.date) : ''} · Tap a driver to add them, then use the arrows to reorder. Saved on this device only until Supabase is wired.</p>
        {saved && <p className="mt-2 flex items-center gap-2 rounded-md bg-success/15 px-3 py-2 text-sm text-success" role="status"><IconCheck /> Saved locally — this is a demo save, not a server submission.</p>}
      </section>

      <section className="carbon-panel p-4">
        <h3 className="text-base">Your Top 10 ({top10.length}/10)</h3>
        <div className="kerb my-2" />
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

      <section className="carbon-panel space-y-4 p-4">
        <PickSelect label="Pole position (Q3 winner)" value={pole} onChange={setPole} />
        <PickSelect label="Fastest lap" value={fl} onChange={setFl} />
        <PickSelect label="DNF pick (will not finish)" value={dnf} onChange={setDnf} />
      </section>

      <section className="carbon-panel p-4">
        <h3 className="text-base">Add drivers</h3>
        <div className="mt-2 grid grid-cols-1 gap-2">
          {remaining.map((d) => (
            <button key={d.id} disabled={top10.length >= 10} onClick={() => setTop10([...top10, d.id])}
              className="press tap-target rounded-md bg-white/5 px-3 text-left text-ink disabled:opacity-40">
              <DriverRow driver={d} right={<span className="flex items-center gap-1 font-semibold text-gold"><IconPlus /> Add</span>} />
            </button>
          ))}
        </div>
      </section>

      <button onClick={save} disabled={top10.length !== 10}
        className="press tap-target w-full rounded-md bg-f1red px-4 font-bold text-on-accent disabled:opacity-40">
        {top10.length === 10 ? 'Save prediction (local demo)' : `Add ${10 - top10.length} more driver${10 - top10.length === 1 ? '' : 's'} to save`}
      </button>
      <p className="text-center text-xs text-muted">Server lock deadlines &amp; scoring apply once Supabase is wired (docs/SCORING.md).</p>
    </div>
  )
}

function SprintTab({ race }: { race: Race2027 | null }) {
  const sprintRace = race?.sprint ? race : RACES_2027.find((r) => r.sprint && new Date(r.date) >= new Date()) ?? RACES_2027[0]!
  const round = sprintRace.round
  const [top8, setTop8] = useState<string[]>(() => store.sprintPick(round)?.top8 ?? [])
  const [pole, setPole] = useState<string | null>(() => store.sprintPick(round)?.pole ?? null)
  const [saved, setSaved] = useState(false)
  const remaining = DRIVERS_2027.filter((d) => !top8.includes(d.id))

  function save() {
    const pick: SprintPick = { top8, pole, savedAt: new Date().toISOString() }
    store.saveSprintPick(round, pick)
    setSaved(true)
  }

  return (
    <div className="space-y-4">
      <section className="carbon-panel p-4">
        <p className="text-xs tracking-widest text-gold">SPRINT · R{round} {sprintRace.gp}</p>
        <h2 className="mt-1 text-xl">Sprint — {sprintRace.gp}</h2>
        <p className="text-sm text-muted">Round {round} · {fmtDate(sprintRace.date)} · Top 8 + sprint pole. 1 pt per exact place, +1 for sprint pole (max 9). 10 sprints in 2027 — 360 sprint points on offer.</p>
        {saved && <p className="mt-2 flex items-center gap-2 rounded-md bg-success/15 px-3 py-2 text-sm text-success" role="status"><IconCheck /> Saved locally — demo save only.</p>}
      </section>
      <section className="carbon-panel p-4">
        <h3 className="text-base">Your Top 8 ({top8.length}/8)</h3>
        <div className="kerb my-2" />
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
        {top8.length === 0 && <p className="text-sm text-muted">No drivers yet — pick from the list below.</p>}
      </section>
      <section className="carbon-panel p-4">
        <PickSelect label="Sprint pole" value={pole} onChange={setPole} />
      </section>
      <section className="carbon-panel p-4">
        <h3 className="text-base">Add drivers</h3>
        <div className="mt-2 grid grid-cols-1 gap-2">
          {remaining.map((d) => (
            <button key={d.id} disabled={top8.length >= 8} onClick={() => setTop8([...top8, d.id])}
              className="press tap-target rounded-md bg-white/5 px-3 text-left text-ink disabled:opacity-40">
              <DriverRow driver={d} right={<span className="flex items-center gap-1 font-semibold text-gold"><IconPlus /> Add</span>} />
            </button>
          ))}
        </div>
      </section>
      <button onClick={save} disabled={top8.length !== 8}
        className="press tap-target w-full rounded-md bg-f1red px-4 font-bold text-on-accent disabled:opacity-40">
        {top8.length === 8 ? 'Save sprint prediction (local demo)' : `Add ${8 - top8.length} more driver${8 - top8.length === 1 ? '' : 's'} to save`}
      </button>
    </div>
  )
}

function StandingsTab() {
  return (
    <div className="space-y-4">
      <section className="carbon-panel p-4">
        <p className="text-xs tracking-widest text-gold">STANDINGS · 2027</p>
        <h2 className="mt-1 text-xl">2027 Standings</h2>
        <div className="kerb my-2" />
        <p className="rounded-md bg-gold/10 px-3 py-2 text-sm text-gold" role="status">TBD — the 2027 season has not started. No official results exist yet, so no standings are shown. Do not treat the driver list below as a ranking.</p>
        <p className="mt-3 text-sm text-muted">Once racing starts, official driver &amp; constructor standings will come from the F1 results feed (via Supabase sync — see docs/SUPABASE.md). GP points: 25-18-15-12-10-8-6-4-2-1. Sprint points: 8-7-6-5-4-3-2-1.</p>
      </section>
      <section className="carbon-panel p-4">
        <h3 className="text-base">2027 grid (alphabetical by team — not a ranking)</h3>
        <div className="mt-2 divide-y divide-line">
          {DRIVERS_2027.map((d, i) => (
            <div key={d.id} className="flex items-center gap-2 py-1">
              <span className="num w-8 shrink-0 text-center text-lg font-bold text-muted">{String(i + 1).padStart(2, '0')}</span>
              <div className="min-w-0 flex-1"><DriverRow driver={d} /></div>
              <span className="num shrink-0 text-right font-bold text-muted">TBD pts</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function LeaderboardTab() {
  return (
    <div className="space-y-4">
      <section className="carbon-panel p-4">
        <p className="text-xs tracking-widest text-gold">LEAGUE · LEADERBOARD</p>
        <h2 className="mt-1 text-xl">Leaderboard</h2>
        <div className="kerb my-2" />
        <p className="rounded-md bg-gold/10 px-3 py-2 text-sm text-gold" role="status">DEMO DATA — sample players only. The real leaderboard appears once Supabase is wired.</p>
      </section>
      <section className="carbon-panel divide-y divide-line p-4">
        {DEMO_LEADERBOARD.map((p) => (
          <div key={p.rank} className={`flex min-h-12 items-center gap-3 rounded-md px-2 py-2 ${p.rank === 1 ? 'row-gold' : ''}`}>
            <span className={`num w-10 shrink-0 text-center text-xl font-bold ${p.rank === 1 ? 'text-gold' : 'text-ink'}`}>P{p.rank}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-ink">{p.name}</div>
              <div className="text-xs text-muted">{p.exactTop10} exact Top 10s · {p.poles} poles · {p.roundsPlayed} rounds</div>
            </div>
            <span className="num shrink-0 text-right text-lg font-bold text-gold">{p.points} pts</span>
          </div>
        ))}
      </section>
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
      <section className="carbon-panel p-4">
        <p className="text-xs tracking-widest text-gold">HEAD-TO-HEAD</p>
        <h2 className="mt-1 text-xl">Head-to-Head</h2>
        <div className="kerb my-2" />
        <p className="rounded-md bg-gold/10 px-3 py-2 text-sm text-gold" role="status">DEMO DATA — sample players only.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {([['Player A', a, setA], ['Player B', b, setB]] as const).map(([label, val, set]) => (
            <label key={label} className="block">
              <span className="text-sm text-muted">{label}</span>
              <select value={val} onChange={(e) => set(e.target.value)} className="press mt-2 min-h-12 w-full rounded-md border border-line bg-carbon-pop px-3 py-3 text-ink">
                {names.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          ))}
        </div>
      </section>
      <section className="carbon-panel p-4">
        <div className="grid grid-cols-3 gap-2 text-center font-bold">
          <span className="display text-ink">{a}</span><span className="text-muted">VS</span><span className="display text-ink">{b}</span>
        </div>
        <div className="mt-3 divide-y divide-line">
          {rows.map(([label, va, vb]) => (
            <div key={label} className="grid grid-cols-3 items-center gap-2 py-2 text-center">
              <span className={`num text-lg font-bold ${va > vb ? 'text-gold' : 'text-ink'}`}>{va}</span>
              <span className="text-sm text-muted">{label}</span>
              <span className={`num text-lg font-bold ${vb > va ? 'text-gold' : 'text-ink'}`}>{vb}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-center text-sm text-muted">{a} leads {pa.points - pb.points >= 0 ? `by ${pa.points - pb.points}` : `— ${b} leads by ${pb.points - pa.points}`} points (demo).</p>
      </section>
    </div>
  )
}

function CalendarTab({ goPredict }: { goPredict: () => void }) {
  const [reminders, setReminders] = useState<string[]>(() => store.reminders())
  return (
    <div className="space-y-4">
      <section className="carbon-panel p-4">
        <p className="text-xs tracking-widest text-gold">SCHEDULE · 2027</p>
        <h2 className="mt-1 text-xl">2027 Calendar — 24 rounds</h2>
        <div className="kerb my-2" />
        <p className="text-sm text-muted">All dates confirmed (F1/FIA, 16 Sep 2026). Tap the bell to set a local reminder on this device. Türkiye: subject to FIA homologation. Las Vegas is a Saturday race.</p>
      </section>
      <div className="space-y-2">
        {RACES_2027.map((r) => {
          const on = reminders.includes(String(r.round))
          return (
            <article key={r.round} className="carbon-panel flex min-h-16 items-center gap-3 p-3">
              <span className={`num flex h-12 w-12 shrink-0 items-center justify-center rounded-md border text-center text-base font-bold ${r.sprint ? 'border-gold text-gold' : 'border-line text-ink'}`}>R{r.round}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold text-ink">{r.gp}</div>
                <div className="text-xs text-muted">{r.circuit}, {r.country} · {fmtDate(r.date)}</div>
                {r.sprint && <span className="mt-1 inline-block rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-bold tracking-wider text-gold">SPRINT</span>}
                {r.note && <div className="text-xs text-gold">{r.note}</div>}
              </div>
              <button
                type="button"
                aria-label={`Reminder for ${r.gp}`}
                aria-pressed={on}
                onClick={() => setReminders(store.toggleReminder(r.round))}
                className={`press tap-target flex shrink-0 items-center gap-2 rounded-full px-3 text-sm font-semibold ${on ? 'bg-gold text-gold-ink' : 'bg-white/5 text-muted'}`}
              >
                <IconBell />
                {on ? 'On' : 'Off'}
              </button>
            </article>
          )
        })}
      </div>
      <button onClick={goPredict} className="press tap-target w-full rounded-md bg-f1red px-4 font-bold text-on-accent">Predict the next GP</button>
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
  return (
    <div className="space-y-4">
      <section className="carbon-panel p-4 text-center">
        <img src="icon.png" alt="Downforce logo" className="mx-auto h-20 w-20 rounded-xl object-cover" />
        <h2 className="mt-3 text-xl">Your profile</h2>
        <p className="text-sm text-muted">Sign in to save predictions to the league, join the leaderboard and get lock reminders.</p>
        <div className="kerb my-3" />
        {!supabaseConfigured ? (
          <>
            <button type="button" disabled className="tap-target w-full cursor-not-allowed rounded-md bg-white/10 px-4 font-bold text-muted">Continue with Google — disabled</button>
            <p className="mt-2 text-xs text-gold">Auth is not wired yet. No login is faked. Follow docs/SUPABASE.md to create the Supabase project and enable Google Auth, then set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.</p>
          </>
        ) : session ? (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold text-xl font-bold text-gold-ink" aria-hidden="true">
              {(email ?? 'D').charAt(0).toUpperCase()}
            </div>
            <p className="mt-3 font-semibold text-ink">{email}</p>
            <p className="text-sm text-muted">Signed in with Google</p>
            <button type="button" onClick={onSignOut} className="press tap-target mt-4 w-full rounded-md border border-f1red px-4 font-bold text-f1red">Sign out</button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="press tap-target flex w-full items-center justify-center gap-3 rounded-md bg-white px-4 font-bold text-black disabled:opacity-60"
            >
              <IconGoogleG />
              {signingIn ? 'Opening Google sign-in…' : 'Continue with Google'}
            </button>
            {signingIn && (
              <button type="button" onClick={onCancelSignIn} className="press tap-target mt-2 w-full rounded-md bg-white/5 px-4 font-semibold text-muted">Cancel sign-in</button>
            )}
            {authError && (
              <p className="mt-3 rounded-md bg-danger/15 px-3 py-2 text-left text-sm text-danger" role="alert">
                Sign-in failed: {authError}
              </p>
            )}
            <p className="mt-2 text-xs text-muted">You will be taken to Google in your browser, then returned to the app to finish signing in.</p>
          </>
        )}
      </section>
      <section className="carbon-panel p-4">
        <h3 className="text-base">Account status</h3>
        <ul className="mt-2 space-y-2 text-sm text-muted">
          <li>· Signed in: {session ? `Yes — ${email}` : 'No'}</li>
          <li>· Supabase: {supabaseConfigured ? 'Configured' : 'Not configured'}</li>
          <li>· Picks stored: on this device only (localStorage)</li>
          <li>· Season: 2027 · 24 rounds · 11 teams · 22 drivers</li>
        </ul>
      </section>
      <section className="carbon-panel p-4" aria-labelledby="updates-heading">
        <h3 id="updates-heading" className="text-base">App updates</h3>
        <p className="mt-1 text-sm text-muted">The app checks for new builds once a day. You can also check right now — nothing downloads without your tap.</p>
        {updateInfo?.available ? (
          <>
            <p className="mt-3 rounded-md bg-gold/10 px-3 py-2 text-sm text-gold">Update available — {updateInfo.version}</p>
            <button type="button" onClick={onDownloadUpdate} className="press tap-target mt-3 w-full rounded-md bg-f1red px-4 font-bold text-on-accent">Download update</button>
          </>
        ) : (
          manualUpdateCheckDone && <p className="mt-3 text-sm text-muted" role="status">You're up to date.</p>
        )}
        <button type="button" onClick={onCheckForUpdates} disabled={checkingUpdate} className="press tap-target mt-3 w-full rounded-md bg-white/5 px-4 font-semibold text-ink disabled:opacity-60">
          {checkingUpdate ? 'Checking for updates…' : 'Check for updates'}
        </button>
      </section>
    </div>
  )
}
