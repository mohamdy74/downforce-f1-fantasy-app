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
function Svg({ children, label, size = 20 }: { children: ReactNode; label?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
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
const IconInfo = () => (
  <Svg>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4" />
    <path d="M12 8h.01" />
  </Svg>
)
/* Nav icons (16px, same 2px-stroke outline family, aria-hidden — the
   text label is present). */
const IconHome = () => (
  <Svg size={16}>
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <path d="M9 22V12h6v10" />
  </Svg>
)
const IconFlag = () => (
  <Svg size={16}>
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
    <path d="M4 22v-7" />
  </Svg>
)
const IconZap = () => (
  <Svg size={16}>
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </Svg>
)
const IconTrophy = () => (
  <Svg size={16}>
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </Svg>
)
const IconMedal = () => (
  <Svg size={16}>
    <path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15" />
    <circle cx="12" cy="15" r="6" />
    <path d="m9 15 2 2 4-4" />
  </Svg>
)
const IconCompare = () => (
  <Svg size={16}>
    <path d="M8 3 4 7l4 4" />
    <path d="M4 7h16" />
    <path d="m16 21 4-4-4-4" />
    <path d="M20 17H4" />
  </Svg>
)
const IconCalendar = () => (
  <Svg size={16}>
    <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
    <path d="M16 2v4" />
    <path d="M8 2v4" />
    <path d="M3 10h18" />
  </Svg>
)
const IconUserCircle = () => (
  <Svg size={16}>
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="10" r="4" />
    <path d="M18 20a6 6 0 0 0-12 0" />
  </Svg>
)
/** Icon per nav tab (aria-hidden via Svg's default). */
const NAV_ICONS: Record<Tab, ReactNode> = {
  home: <IconHome />,
  predict: <IconFlag />,
  sprint: <IconZap />,
  standings: <IconTrophy />,
  leaderboard: <IconMedal />,
  h2h: <IconCompare />,
  calendar: <IconCalendar />,
  profile: <IconUserCircle />,
}
/** Google "G" mark (single-colour, official shape) for the sign-in button. */
const IconGoogleG = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="#4285f4" aria-hidden="true" focusable="false">
    <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
  </svg>
)

/** Small red square bullet for info lists. */
function SquareBullet() {
  return <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-[2px] bg-f1red" aria-hidden="true" />
}

/** Gold-tinted notice / empty state — intentional panel, not a plain box. */
function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="notice flex items-start gap-2.5 rounded-lg px-3.5 py-3 text-sm leading-relaxed" role="status">
      <span className="mt-0.5 shrink-0"><IconInfo /></span>
      <span>{children}</span>
    </p>
  )
}

/** Section heading + hairline divider (replaces the kerb inside cards). */
function SectionHead({ children }: { children: ReactNode }) {
  return (
    <div>
      <h2 className="text-base tracking-[0.08em]">{children}</h2>
      <div className="my-3 border-t border-line" aria-hidden="true" />
    </div>
  )
}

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

/** Driver row with a refined 3px team-colour bar (2px radius). */
function DriverRow({ driver, right }: { driver: Driver2027; right?: ReactNode }) {
  return (
    <div className="relative flex min-h-12 items-center gap-3 py-2 pl-3">
      <span aria-hidden="true" className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full" style={{ background: TEAM_COLORS[driver.team] ?? '#888' }} />
      <span className="num w-9 shrink-0 text-lg font-bold text-gold">#{driver.number}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-semibold text-ink">{driver.name}{driver.rookie ? ' · Rookie' : ''}</div>
        <div className="text-[13px] text-muted">{driver.team}</div>
        {driver.numberNote && <div className="text-xs text-gold">{driver.numberNote}</div>}
      </div>
      {right}
    </div>
  )
}

/** One row of an ordered Top 10 / Top 8 list, with 48dp reorder controls.
    P1 gets the gold treatment: gold numeral + subtle gold tint. */
function OrderedPickRow({ driver, position, onMove, onRemove }: {
  driver: Driver2027
  position: number
  onMove: (dir: -1 | 1) => void
  onRemove: () => void
}) {
  const isP1 = position === 1
  return (
    <li className={`flex items-center gap-2 rounded-lg px-1 py-1 ${isP1 ? 'bg-gold/[0.07]' : ''}`}>
      <span className={`num w-8 shrink-0 text-center text-2xl font-bold ${isP1 ? 'text-gold' : 'text-ink'}`}>{position}</span>
      <div className="min-w-0 flex-1"><DriverRow driver={driver} /></div>
      <div className="flex shrink-0 gap-2">
        <button type="button" aria-label={`Move ${driver.name} up`} onClick={() => onMove(-1)} className="press tap-target icon-btn flex items-center justify-center">
          <IconChevronUp />
        </button>
        <button type="button" aria-label={`Move ${driver.name} down`} onClick={() => onMove(1)} className="press tap-target icon-btn flex items-center justify-center">
          <IconChevronDown />
        </button>
        <button type="button" aria-label={`Remove ${driver.name}`} onClick={onRemove} className="press tap-target icon-btn flex items-center justify-center text-danger">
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
      <span className="field-label">{label}</span>
      <select
        className="field-select press mt-2"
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

/** Compact divider-separated "Add drivers" list (not big separate buttons). */
function AddDriversList({ remaining, full, onAdd }: {
  remaining: Driver2027[]
  full: boolean
  onAdd: (id: string) => void
}) {
  return (
    <div className="divide-y divide-line">
      {remaining.map((d) => (
        <button key={d.id} type="button" disabled={full} onClick={() => onAdd(d.id)}
          className="press tap-target flex w-full items-center gap-2 py-1 text-left disabled:opacity-40">
          <div className="min-w-0 flex-1"><DriverRow driver={d} /></div>
          <span className="flex shrink-0 items-center gap-1 pr-1 text-sm font-semibold text-gold"><IconPlus /> Add</span>
        </button>
      ))}
    </div>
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
      <a href="#main" className="skip-link">Skip to main content</a>
      {/* Header pins at viewport top 0 with the safe-area inset as its own
          top padding, so it never leaves a gap for content to scroll
          through above it, and the title never slides under the status
          bar / camera cutout. Solid background so nothing shows through. */}
      <header className="sticky top-0 z-10 border-b border-line bg-carbon pt-[env(safe-area-inset-top,0px)]">
        <div className="flex items-center gap-3 px-4 pb-2.5 pt-3">
          <img src="icon.png" alt="Downforce logo — black D with red speed lines" className="h-11 w-11 rounded-xl border border-line bg-surface-raised object-cover" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[22px] leading-none">Downforce</h1>
            <p className="mt-1 text-[11px] font-semibold tracking-[0.18em] text-muted">2027 F1 FANTASY · PREDICTION LEAGUE</p>
          </div>
          <div className="flex shrink-0 gap-1.5" aria-label="Start lights">
            {[0, 1, 2, 3, 4].map((i) => <span key={i} className={`start-light ${i < 3 ? '' : 'off'}`} />)}
          </div>
        </div>
        <div className="kerb mx-4" />
        <nav className="flex gap-2 overflow-x-auto px-2 py-2" aria-label="Sections">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}
              className={`press tap-target flex shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ${tab === t.id ? 'bg-f1red text-on-accent shadow-glow-red' : 'border border-line bg-surface-raised text-muted'}`}>
              {NAV_ICONS[t.id]}
              {t.label}
            </button>
          ))}
        </nav>
      </header>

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

      <footer className="px-4 pt-6 text-center text-xs leading-relaxed text-muted">
        <p>2027 season data confirmed 28 Nov 2026 · 24 rounds · 10 sprints · 22 drivers.</p>
        <p className="mt-1">Demo / local mode until Supabase is wired — see README &amp; docs/SUPABASE.md.</p>
      </footer>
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

function HomeTab({ upcoming, countdown, go }: {
  upcoming: Race2027 | null
  countdown: ReturnType<typeof useCountdown>
  go: (t: Tab) => void
}) {
  const sprintRaces = RACES_2027.filter((r) => r.sprint)
  const pad = (v: number) => String(v).padStart(2, '0')
  const glanceItems: ReactNode[] = [
    <>Opener: Bahrain, Sun 14 Mar 2027 — Finale: Abu Dhabi, Sun 12 Dec 2027</>,
    <>{sprintRaces.length} sprint weekends — most ever. Sprint points pool: 360 (was 216).</>,
    <>Portugal &amp; Türkiye return; Barcelona &amp; Zandvoort out; Madrid replaces Barcelona.</>,
    <>Only rookie: Rafael Câmara (Haas). Only change vs 2026: Câmara in, Ocon out.</>,
    <>New teams on the grid: Audi &amp; Cadillac (11 teams, 22 drivers).</>,
  ]
  return (
    <div className="space-y-4">
      {/* Broadcast hero: next GP + one huge countdown line. */}
      <section className="hero-panel p-5" aria-labelledby="next-gp-heading">
        <p className="eyebrow">NEXT UP · ROUND {upcoming?.round ?? '—'} {upcoming?.sprint ? '· SPRINT WEEKEND' : ''}</p>
        <h2 id="next-gp-heading" className="mt-3 text-[28px] leading-tight">{upcoming?.gp ?? 'Season complete'}</h2>
        <p className="mt-1 text-[15px] text-muted">{upcoming ? `${upcoming.circuit}, ${upcoming.country} · ${fmtDate(upcoming.date)}` : ''}</p>
        {upcoming?.note && <p className="mt-1.5 text-sm font-semibold text-gold">{upcoming.note}</p>}
        {upcoming?.middleEastContingency && <p className="mt-1 text-xs text-muted">Contingency flag: see research notes for Middle East rounds.</p>}
        <div
          className="countdown-hero mt-5 flex flex-wrap items-baseline justify-center gap-x-1"
          role="timer"
          aria-label={countdown.done ? 'Race day' : `Next race in ${countdown.d} days, ${countdown.h} hours and ${countdown.m} minutes`}
        >
          {countdown.done ? (
            <span className="cd-num">RACE DAY</span>
          ) : (
            <>
              <span className="cd-num">{pad(countdown.d)}<span className="cd-unit">days</span></span>
              <span className="cd-sep" aria-hidden="true">:</span>
              <span className="cd-num">{pad(countdown.h)}<span className="cd-unit">hrs</span></span>
              <span className="cd-sep" aria-hidden="true">:</span>
              <span className="cd-num">{pad(countdown.m)}<span className="cd-unit">min</span></span>
            </>
          )}
        </div>
        <p className="mt-2 text-center text-[13px] text-muted" aria-hidden="true">
          {countdown.done ? 'Lights out — good luck!' : `+ ${pad(countdown.s)}s · live countdown`}
        </p>
        <div className="kerb my-5" />
        <p className="text-[13px] leading-relaxed text-muted">Lock deadline is enforced server-side once Supabase is wired. Until then, picks save on this device only.</p>
        <div className="mt-4 flex gap-2">
          <button onClick={() => go('predict')} className="press tap-target btn-primary flex-1 px-4">Predict GP Top 10</button>
          {upcoming?.sprint && <button onClick={() => go('sprint')} className="press tap-target btn-ghost-gold flex-1 px-4">Sprint Top 8</button>}
        </div>
      </section>

      <section className="carbon-panel p-5">
        <SectionHead>2027 at a glance</SectionHead>
        <ul className="space-y-3 text-[15px] leading-relaxed text-ink">
          {glanceItems.map((item, i) => (
            <li key={i} className="flex gap-2.5"><SquareBullet /><span>{item}</span></li>
          ))}
        </ul>
        <button onClick={() => go('calendar')} className="press tap-target btn-quiet mt-5 w-full px-4">See full 24-round calendar</button>
      </section>

      <section className="carbon-panel p-5">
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
      <section className="carbon-panel p-5">
        <p className="eyebrow">PREDICT · R{round} {race?.gp ?? 'TBD'}</p>
        <h2 className="mt-2 text-[22px]">Predict GP — {race?.gp ?? 'TBD'}</h2>
        <p className="mt-1 text-[15px] leading-relaxed text-muted">Round {round} · {race ? fmtDate(race.date) : ''} · Tap a driver to add them, then use the arrows to reorder. Saved on this device only until Supabase is wired.</p>
        {saved && <p className="mt-3 flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2.5 text-sm text-success" role="status"><IconCheck /> Saved locally — this is a demo save, not a server submission.</p>}
      </section>

      <section className="carbon-panel p-5">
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

      <section className="carbon-panel space-y-4 p-5">
        <PickSelect label="Pole position (Q3 winner)" value={pole} onChange={setPole} />
        <PickSelect label="Fastest lap" value={fl} onChange={setFl} />
        <PickSelect label="DNF pick (will not finish)" value={dnf} onChange={setDnf} />
      </section>

      <section className="carbon-panel p-5">
        <h3 className="text-base tracking-[0.08em]">Add drivers</h3>
        <div className="mb-1 mt-3 border-t border-line" aria-hidden="true" />
        <AddDriversList remaining={remaining} full={top10.length >= 10} onAdd={(id) => setTop10([...top10, id])} />
      </section>

      <button onClick={save} disabled={top10.length !== 10}
        className="press tap-target btn-primary w-full px-4">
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
      <section className="carbon-panel p-5">
        <p className="eyebrow">SPRINT · R{round} {sprintRace.gp}</p>
        <h2 className="mt-2 text-[22px]">Sprint — {sprintRace.gp}</h2>
        <p className="mt-1 text-[15px] leading-relaxed text-muted">Round {round} · {fmtDate(sprintRace.date)} · Top 8 + sprint pole. 1 pt per exact place, +1 for sprint pole (max 9). 10 sprints in 2027 — 360 sprint points on offer.</p>
        {saved && <p className="mt-3 flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2.5 text-sm text-success" role="status"><IconCheck /> Saved locally — demo save only.</p>}
      </section>
      <section className="carbon-panel p-5">
        <h3 className="text-base tracking-[0.08em]">Your Top 8 ({top8.length}/8)</h3>
        <div className="my-3 border-t border-line" aria-hidden="true" />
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
      <section className="carbon-panel p-5">
        <PickSelect label="Sprint pole" value={pole} onChange={setPole} />
      </section>
      <section className="carbon-panel p-5">
        <h3 className="text-base tracking-[0.08em]">Add drivers</h3>
        <div className="mb-1 mt-3 border-t border-line" aria-hidden="true" />
        <AddDriversList remaining={remaining} full={top8.length >= 8} onAdd={(id) => setTop8([...top8, id])} />
      </section>
      <button onClick={save} disabled={top8.length !== 8}
        className="press tap-target btn-primary w-full px-4">
        {top8.length === 8 ? 'Save sprint prediction (local demo)' : `Add ${8 - top8.length} more driver${8 - top8.length === 1 ? '' : 's'} to save`}
      </button>
    </div>
  )
}

function StandingsTab() {
  return (
    <div className="space-y-4">
      <section className="carbon-panel p-5">
        <p className="eyebrow">STANDINGS · 2027</p>
        <h2 className="mt-2 text-[22px]">2027 Standings</h2>
        <div className="my-3 border-t border-line" aria-hidden="true" />
        <Notice>TBD — the 2027 season has not started. No official results exist yet, so no standings are shown. Do not treat the driver list below as a ranking.</Notice>
        <p className="mt-3 text-sm leading-relaxed text-muted">Once racing starts, official driver &amp; constructor standings will come from the F1 results feed (via Supabase sync — see docs/SUPABASE.md). GP points: 25-18-15-12-10-8-6-4-2-1. Sprint points: 8-7-6-5-4-3-2-1.</p>
      </section>
      <section className="carbon-panel p-5">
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
    </div>
  )
}

function LeaderboardTab() {
  return (
    <div className="space-y-4">
      <section className="carbon-panel p-5">
        <p className="eyebrow">LEAGUE · LEADERBOARD</p>
        <h2 className="mt-2 text-[22px]">Leaderboard</h2>
        <div className="my-3 border-t border-line" aria-hidden="true" />
        <Notice>DEMO DATA — sample players only. The real leaderboard appears once Supabase is wired.</Notice>
      </section>
      <section className="carbon-panel divide-y divide-line p-5">
        {DEMO_LEADERBOARD.map((p) => (
          <div key={p.rank} className={`flex min-h-12 items-center gap-3 rounded-lg px-2 py-3 ${p.rank === 1 ? 'row-gold' : ''}`}>
            <span className={`num w-10 shrink-0 text-center text-xl font-bold ${p.rank === 1 ? 'text-gold' : 'text-ink'}`}>P{p.rank}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-base font-semibold text-ink">{p.name}</div>
              <div className="text-[13px] text-muted">{p.exactTop10} exact Top 10s · {p.poles} poles · {p.roundsPlayed} rounds</div>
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
      <section className="carbon-panel p-5">
        <p className="eyebrow">HEAD-TO-HEAD</p>
        <h2 className="mt-2 text-[22px]">Head-to-Head</h2>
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
      <section className="carbon-panel p-5">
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

function CalendarTab({ goPredict }: { goPredict: () => void }) {
  const [reminders, setReminders] = useState<string[]>(() => store.reminders())
  return (
    <div className="space-y-4">
      <section className="carbon-panel p-5">
        <p className="eyebrow">SCHEDULE · 2027</p>
        <h2 className="mt-2 text-[22px]">2027 Calendar — 24 rounds</h2>
        <div className="my-3 border-t border-line" aria-hidden="true" />
        <p className="text-sm leading-relaxed text-muted">All dates confirmed (F1/FIA, 16 Sep 2026). Tap the bell to set a local reminder on this device. Türkiye: subject to FIA homologation. Las Vegas is a Saturday race.</p>
      </section>
      <div className="space-y-2">
        {RACES_2027.map((r) => {
          const on = reminders.includes(String(r.round))
          return (
            <article key={r.round} className="carbon-panel flex min-h-16 items-center gap-3 p-3.5">
              <span className={`num flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border text-base font-bold ${r.sprint ? 'border-gold/60 bg-gold/[0.08] text-gold' : 'border-line bg-surface-raised text-ink'}`}>R{r.round}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-base font-semibold text-ink">{r.gp}</div>
                <div className="text-[13px] text-muted">{r.circuit}, {r.country} · {fmtDate(r.date)}</div>
                {r.sprint && <span className="mt-1.5 inline-block rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-bold tracking-[0.08em] text-gold">SPRINT</span>}
                {r.note && <div className="mt-1 text-xs font-medium text-gold">{r.note}</div>}
              </div>
              <button
                type="button"
                aria-label={`Reminder for ${r.gp}`}
                aria-pressed={on}
                onClick={() => setReminders(store.toggleReminder(r.round))}
                className={`press tap-target flex shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-semibold ${on ? 'bg-gold text-gold-ink' : 'border border-line bg-surface-raised text-muted'}`}
              >
                <IconBell />
                {on ? 'On' : 'Off'}
              </button>
            </article>
          )
        })}
      </div>
      <button onClick={goPredict} className="press tap-target btn-primary w-full px-4">Predict the next GP</button>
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
