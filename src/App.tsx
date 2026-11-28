import { useEffect, useMemo, useState, type ReactNode } from 'react'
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
import { supabaseConfigured } from './lib/supabase'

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

function DriverRow({ driver, right }: { driver: Driver2027; right?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2" style={{ borderLeft: `4px solid ${TEAM_COLORS[driver.team] ?? '#888'}`, paddingLeft: 10 }}>
      <span className="num w-8 shrink-0 text-lg font-bold text-[#e8b64c]">#{driver.number}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold">{driver.name}{driver.rookie ? ' · Rookie' : ''}</div>
        <div className="text-sm text-[#9aa0b4]">{driver.team} · {driver.powerUnit}</div>
        {driver.numberNote && <div className="text-xs text-[#e8b64c]">{driver.numberNote}</div>}
      </div>
      {right}
    </div>
  )
}

function PickSelect({ label, value, onChange, exclude = [] }: {
  label: string; value: string | null; onChange: (v: string | null) => void; exclude?: string[]
}) {
  return (
    <label className="block">
      <span className="display text-sm">{label}</span>
      <select
        className="mt-1 w-full rounded-md border border-white/10 bg-[#1a1d28] px-3 py-3"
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

  return (
    <div className="mx-auto min-h-dvh w-full max-w-xl bg-[#10121a] pb-24 text-[#f5f6f8]">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-[#10121a]/95 backdrop-blur">
        <div className="flex items-center gap-3 px-4 py-3">
          <img src="icon.png" alt="Downforce logo — black D with red speed lines" className="h-11 w-11 rounded-lg object-cover" />
          <div className="flex-1">
            <h1 className="text-xl leading-none">Downforce</h1>
            <p className="text-xs tracking-widest text-[#9aa0b4]">2027 F1 FANTASY · PREDICTION LEAGUE</p>
          </div>
          <div className="flex gap-1" aria-label="Start lights">
            {[0, 1, 2, 3, 4].map((i) => <span key={i} className={`start-light ${i < 3 ? '' : 'off'}`} />)}
          </div>
        </div>
        <div className="kerb mx-4" />
        <nav className="flex gap-1 overflow-x-auto px-2 py-2" aria-label="Sections">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`shrink-0 rounded-full px-3 py-2 text-sm font-semibold ${tab === t.id ? 'bg-[#e10600] text-white' : 'bg-white/5 text-[#9aa0b4]'}`}>
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="px-4 pt-4">
        {tab === 'home' && <HomeTab upcoming={upcoming} countdown={countdown} go={setTab} />}
        {tab === 'predict' && <PredictTab race={upcoming} />}
        {tab === 'sprint' && <SprintTab race={upcoming} />}
        {tab === 'standings' && <StandingsTab />}
        {tab === 'leaderboard' && <LeaderboardTab />}
        {tab === 'h2h' && <H2HTab />}
        {tab === 'calendar' && <CalendarTab goPredict={() => setTab('predict')} />}
        {tab === 'profile' && <ProfileTab />}
      </main>

      <footer className="px-4 pt-6 text-center text-xs text-[#9aa0b4]">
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
  return (
    <div className="space-y-4">
      <section className="carbon-panel p-4">
        <p className="text-xs tracking-widest text-[#e8b64c]">NEXT UP · ROUND {upcoming?.round ?? '—'} {upcoming?.sprint ? '· SPRINT WEEKEND' : ''}</p>
        <h2 className="mt-1 text-2xl">{upcoming?.gp ?? 'Season complete'}</h2>
        <p className="text-[#9aa0b4]">{upcoming ? `${upcoming.circuit}, ${upcoming.country} · ${fmtDate(upcoming.date)}` : ''}</p>
        {upcoming?.note && <p className="mt-1 text-sm text-[#e8b64c]">{upcoming.note}</p>}
        {upcoming?.middleEastContingency && <p className="mt-1 text-xs text-[#9aa0b4]">Contingency flag: see research notes for Middle East rounds.</p>}
        <div className="mt-4 grid grid-cols-4 gap-2 text-center">
          {([['Days', countdown.d], ['Hours', countdown.h], ['Mins', countdown.m], ['Secs', countdown.s]] as const).map(([label, v]) => (
            <div key={label} className="rounded-md bg-black/30 py-3">
              <div className="num text-2xl font-bold">{String(v).padStart(2, '0')}</div>
              <div className="text-xs text-[#9aa0b4]">{label}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-[#9aa0b4]">Lock deadline is enforced server-side once Supabase is wired. Until then, picks save on this device only.</p>
        <div className="mt-4 flex gap-2">
          <button onClick={() => go('predict')} className="flex-1 rounded-md bg-[#e10600] px-4 py-3 font-bold">Predict GP Top 10</button>
          {upcoming?.sprint && <button onClick={() => go('sprint')} className="flex-1 rounded-md border border-[#e8b64c] px-4 py-3 font-bold text-[#e8b64c]">Sprint Top 8</button>}
        </div>
      </section>

      <section className="carbon-panel p-4">
        <h2 className="text-lg">2027 at a glance</h2>
        <div className="kerb my-2" />
        <ul className="space-y-1 text-sm">
          <li>· Opener: Bahrain, Sun 14 Mar 2027 — Finale: Abu Dhabi, Sun 12 Dec 2027</li>
          <li>· {sprintRaces.length} sprint weekends — most ever. Sprint points pool: 360 (was 216).</li>
          <li>· Portugal &amp; Türkiye return; Barcelona &amp; Zandvoort out; Madrid replaces Barcelona.</li>
          <li>· Only rookie: Rafael Câmara (Haas). Only change vs 2026: Câmara in, Ocon out.</li>
          <li>· New teams on the grid: Audi &amp; Cadillac (11 teams, 22 drivers).</li>
        </ul>
        <button onClick={() => go('calendar')} className="mt-3 w-full rounded-md bg-white/5 px-4 py-3 font-semibold">See full 24-round calendar</button>
      </section>

      <section className="carbon-panel p-4">
        <h2 className="text-lg">How scoring works</h2>
        <div className="kerb my-2" />
        <p className="text-sm text-[#9aa0b4]">Top 10: exact +3, 1 off +2, 2 off +1, 3 off −1, 4 off −2, 5+ off −3. Pole +3 · Fastest lap +3 · DNF +1. Perfect Top 10 +10 · Perfect weekend +15. No submission −25. Sprint: +1 per exact Top 8 place, sprint pole +1 (max 9). Full rules in docs/SCORING.md.</p>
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
        <h2 className="text-xl">Predict GP — {race?.gp ?? 'TBD'}</h2>
        <p className="text-sm text-[#9aa0b4]">Round {round} · {race ? fmtDate(race.date) : ''} · Tap a driver to add them, then use ↑ ↓ to reorder. Saved on this device only until Supabase is wired.</p>
        {saved && <p className="mt-2 rounded-md bg-emerald-500/15 px-3 py-2 text-sm text-emerald-300">Saved locally ✓ — this is a demo save, not a server submission.</p>}
      </section>

      <section className="carbon-panel p-4">
        <h3 className="text-base">Your Top 10 ({top10.length}/10)</h3>
        <div className="kerb my-2" />
        {top10.length === 0 && <p className="text-sm text-[#9aa0b4]">No drivers yet — pick from the list below.</p>}
        <ol className="divide-y divide-white/5">
          {top10.map((id, i) => {
            const d = driverById(id)!
            return (
              <li key={id} className="flex items-center gap-2 py-1">
                <span className="num w-6 text-lg font-bold">{i + 1}</span>
                <div className="flex-1"><DriverRow driver={d} /></div>
                <div className="flex flex-col gap-1">
                  <button aria-label={`Move ${d.name} up`} onClick={() => setTop10(move(top10, i, -1))} className="rounded bg-white/10 px-2 py-1">↑</button>
                  <button aria-label={`Move ${d.name} down`} onClick={() => setTop10(move(top10, i, 1))} className="rounded bg-white/10 px-2 py-1">↓</button>
                  <button aria-label={`Remove ${d.name}`} onClick={() => setTop10(top10.filter((x) => x !== id))} className="rounded bg-white/10 px-2 py-1">✕</button>
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="carbon-panel space-y-3 p-4">
        <PickSelect label="Pole position (Q3 winner)" value={pole} onChange={setPole} />
        <PickSelect label="Fastest lap" value={fl} onChange={setFl} />
        <PickSelect label="DNF pick (will not finish)" value={dnf} onChange={setDnf} />
      </section>

      <section className="carbon-panel p-4">
        <h3 className="text-base">Add drivers</h3>
        <div className="mt-2 grid grid-cols-1 gap-1">
          {remaining.map((d) => (
            <button key={d.id} disabled={top10.length >= 10} onClick={() => setTop10([...top10, d.id])}
              className="rounded-md bg-white/5 px-3 py-2 text-left disabled:opacity-40">
              <DriverRow driver={d} right={<span className="text-[#e8b64c]">+ Add</span>} />
            </button>
          ))}
        </div>
      </section>

      <button onClick={save} disabled={top10.length !== 10}
        className="w-full rounded-md bg-[#e10600] px-4 py-4 font-bold disabled:opacity-40">
        {top10.length === 10 ? 'Save prediction (local demo)' : `Add ${10 - top10.length} more driver${10 - top10.length === 1 ? '' : 's'} to save`}
      </button>
      <p className="text-center text-xs text-[#9aa0b4]">Server lock deadlines &amp; scoring apply once Supabase is wired (docs/SCORING.md).</p>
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
        <h2 className="text-xl">Sprint — {sprintRace.gp}</h2>
        <p className="text-sm text-[#9aa0b4]">Round {round} · {fmtDate(sprintRace.date)} · Top 8 + sprint pole. 1 pt per exact place, +1 for sprint pole (max 9). 10 sprints in 2027 — 360 sprint points on offer.</p>
        {saved && <p className="mt-2 rounded-md bg-emerald-500/15 px-3 py-2 text-sm text-emerald-300">Saved locally ✓ — demo save only.</p>}
      </section>
      <section className="carbon-panel p-4">
        <h3 className="text-base">Your Top 8 ({top8.length}/8)</h3>
        <div className="kerb my-2" />
        <ol className="divide-y divide-white/5">
          {top8.map((id, i) => {
            const d = driverById(id)!
            return (
              <li key={id} className="flex items-center gap-2 py-1">
                <span className="num w-6 text-lg font-bold">{i + 1}</span>
                <div className="flex-1"><DriverRow driver={d} /></div>
                <div className="flex flex-col gap-1">
                  <button aria-label={`Move ${d.name} up`} onClick={() => setTop8(move(top8, i, -1))} className="rounded bg-white/10 px-2 py-1">↑</button>
                  <button aria-label={`Move ${d.name} down`} onClick={() => setTop8(move(top8, i, 1))} className="rounded bg-white/10 px-2 py-1">↓</button>
                  <button aria-label={`Remove ${d.name}`} onClick={() => setTop8(top8.filter((x) => x !== id))} className="rounded bg-white/10 px-2 py-1">✕</button>
                </div>
              </li>
            )
          })}
        </ol>
        {top8.length === 0 && <p className="text-sm text-[#9aa0b4]">No drivers yet — pick from the list below.</p>}
      </section>
      <section className="carbon-panel p-4">
        <PickSelect label="Sprint pole" value={pole} onChange={setPole} />
      </section>
      <section className="carbon-panel p-4">
        <h3 className="text-base">Add drivers</h3>
        <div className="mt-2 grid grid-cols-1 gap-1">
          {remaining.map((d) => (
            <button key={d.id} disabled={top8.length >= 8} onClick={() => setTop8([...top8, d.id])}
              className="rounded-md bg-white/5 px-3 py-2 text-left disabled:opacity-40">
              <DriverRow driver={d} right={<span className="text-[#e8b64c]">+ Add</span>} />
            </button>
          ))}
        </div>
      </section>
      <button onClick={save} disabled={top8.length !== 8}
        className="w-full rounded-md bg-[#e10600] px-4 py-4 font-bold disabled:opacity-40">
        {top8.length === 8 ? 'Save sprint prediction (local demo)' : `Add ${8 - top8.length} more driver${8 - top8.length === 1 ? '' : 's'} to save`}
      </button>
    </div>
  )
}

function StandingsTab() {
  return (
    <div className="space-y-4">
      <section className="carbon-panel p-4">
        <h2 className="text-xl">2027 Standings</h2>
        <div className="kerb my-2" />
        <p className="rounded-md bg-[#e8b64c]/10 px-3 py-2 text-sm text-[#e8b64c]">TBD — the 2027 season has not started. No official results exist yet, so no standings are shown. Do not treat the driver list below as a ranking.</p>
        <p className="mt-3 text-sm text-[#9aa0b4]">Once racing starts, official driver &amp; constructor standings will come from the F1 results feed (via Supabase sync — see docs/SUPABASE.md). GP points: 25-18-15-12-10-8-6-4-2-1. Sprint points: 8-7-6-5-4-3-2-1.</p>
      </section>
      <section className="carbon-panel p-4">
        <h3 className="text-base">2027 grid (alphabetical by team — not a ranking)</h3>
        <div className="divide-y divide-white/5">
          {DRIVERS_2027.map((d) => (
            <div key={d.id} className="flex items-center justify-between py-1">
              <DriverRow driver={d} />
              <span className="num text-[#9aa0b4]">TBD pts</span>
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
        <h2 className="text-xl">Leaderboard</h2>
        <div className="kerb my-2" />
        <p className="rounded-md bg-[#e8b64c]/10 px-3 py-2 text-sm text-[#e8b64c]">DEMO DATA — sample players only. The real leaderboard appears once Supabase is wired.</p>
      </section>
      <section className="carbon-panel divide-y divide-white/5 p-4">
        {DEMO_LEADERBOARD.map((p) => (
          <div key={p.rank} className="flex items-center gap-3 py-2">
            <span className="num w-8 text-xl font-bold">{p.rank}</span>
            <div className="flex-1">
              <div className="font-semibold">{p.name}</div>
              <div className="text-xs text-[#9aa0b4]">{p.exactTop10} exact Top 10s · {p.poles} poles · {p.roundsPlayed} rounds</div>
            </div>
            <span className="num text-lg font-bold text-[#e8b64c]">{p.points} pts</span>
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
        <h2 className="text-xl">Head-to-Head</h2>
        <div className="kerb my-2" />
        <p className="rounded-md bg-[#e8b64c]/10 px-3 py-2 text-sm text-[#e8b64c]">DEMO DATA — sample players only.</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {([['Player A', a, setA], ['Player B', b, setB]] as const).map(([label, val, set]) => (
            <label key={label} className="block">
              <span className="text-sm text-[#9aa0b4]">{label}</span>
              <select value={val} onChange={(e) => set(e.target.value)} className="mt-1 w-full rounded-md border border-white/10 bg-[#1a1d28] px-3 py-3">
                {names.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          ))}
        </div>
      </section>
      <section className="carbon-panel p-4">
        <div className="grid grid-cols-3 gap-2 text-center font-bold">
          <span className="display">{a}</span><span className="text-[#9aa0b4]">VS</span><span className="display">{b}</span>
        </div>
        <div className="mt-3 divide-y divide-white/5">
          {rows.map(([label, va, vb]) => (
            <div key={label} className="grid grid-cols-3 gap-2 py-2 text-center">
              <span className={`num text-lg font-bold ${va > vb ? 'text-[#e8b64c]' : ''}`}>{va}</span>
              <span className="text-sm text-[#9aa0b4]">{label}</span>
              <span className={`num text-lg font-bold ${vb > va ? 'text-[#e8b64c]' : ''}`}>{vb}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-center text-sm text-[#9aa0b4]">{a} leads {pa.points - pb.points >= 0 ? `by ${pa.points - pb.points}` : `— ${b} leads by ${pb.points - pa.points}`} points (demo).</p>
      </section>
    </div>
  )
}

function CalendarTab({ goPredict }: { goPredict: () => void }) {
  const [reminders, setReminders] = useState<string[]>(() => store.reminders())
  return (
    <div className="space-y-4">
      <section className="carbon-panel p-4">
        <h2 className="text-xl">2027 Calendar — 24 rounds</h2>
        <div className="kerb my-2" />
        <p className="text-sm text-[#9aa0b4]">All dates confirmed (F1/FIA, 16 Sep 2026). Tap 🔔 to set a local reminder on this device. Türkiye: subject to FIA homologation. Las Vegas is a Saturday race.</p>
      </section>
      <div className="space-y-2">
        {RACES_2027.map((r) => {
          const on = reminders.includes(String(r.round))
          return (
            <article key={r.round} className="carbon-panel flex items-center gap-3 p-3">
              <span className="num w-8 shrink-0 text-center text-lg font-bold">R{r.round}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{r.gp}{r.sprint ? ' · SPRINT' : ''}</div>
                <div className="text-xs text-[#9aa0b4]">{r.circuit}, {r.country} · {fmtDate(r.date)}</div>
                {r.note && <div className="text-xs text-[#e8b64c]">{r.note}</div>}
              </div>
              <button aria-label={`Reminder for ${r.gp}`} onClick={() => setReminders(store.toggleReminder(r.round))}
                className={`shrink-0 rounded-full px-3 py-2 text-sm ${on ? 'bg-[#e8b64c] text-black' : 'bg-white/5'}`}>
                {on ? '🔔 On' : '🔔 Off'}
              </button>
            </article>
          )
        })}
      </div>
      <button onClick={goPredict} className="w-full rounded-md bg-[#e10600] px-4 py-4 font-bold">Predict the next GP</button>
    </div>
  )
}

function ProfileTab() {
  return (
    <div className="space-y-4">
      <section className="carbon-panel p-4 text-center">
        <img src="icon.png" alt="Downforce logo" className="mx-auto h-20 w-20 rounded-xl object-cover" />
        <h2 className="mt-3 text-xl">Your profile</h2>
        <p className="text-sm text-[#9aa0b4]">Sign in to save predictions to the league, join the leaderboard and get lock reminders.</p>
        <div className="kerb my-3" />
        {supabaseConfigured ? (
          <button className="w-full rounded-md bg-white px-4 py-3 font-bold text-black">Continue with Google</button>
        ) : (
          <>
            <button disabled className="w-full cursor-not-allowed rounded-md bg-white/10 px-4 py-3 font-bold text-[#9aa0b4]">Continue with Google — disabled</button>
            <p className="mt-2 text-xs text-[#e8b64c]">Auth is not wired yet. No login is faked. Follow docs/SUPABASE.md to create the Supabase project and enable Google Auth, then set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.</p>
          </>
        )}
      </section>
      <section className="carbon-panel p-4">
        <h3 className="text-base">Account status</h3>
        <ul className="mt-2 space-y-1 text-sm text-[#9aa0b4]">
          <li>· Signed in: No (demo mode)</li>
          <li>· Supabase: {supabaseConfigured ? 'Configured' : 'Not configured'}</li>
          <li>· Picks stored: on this device only (localStorage)</li>
          <li>· Season: 2027 · 24 rounds · 11 teams · 22 drivers</li>
        </ul>
      </section>
    </div>
  )
}
