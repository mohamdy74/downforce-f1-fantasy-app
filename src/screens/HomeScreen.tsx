// Home (Paddock) — extracted verbatim from App.tsx (ARCH-04):
// the app root owned auth + theme + updates + nav AND this ~170-line
// screen. Home edits no longer touch the app root. Props are
// unchanged from the inline version.
import { useMemo } from 'react'
import {
  DEMO_H2H,
  DEMO_LEADERBOARD,
  DEMO_USER_NAME,
  DEMO_USER_POINTS,
  RACES_2027,
  type Race2027,
} from '../data/season2027'
import { useCountdown, isRacePast } from '../lib/utils'
import { sessionsFor, type PredictMode } from '../lib/predict'
import { AvatarCircle } from '../components/AvatarCircle'
import { ScreenTitle } from '../components/ScreenTitle'
import { SessionRow } from '../components/SessionRow'
import { trackOutlinePath, trackOutlineViewBox } from '../components/TrackOutline'

/* --- Home (Paddock) ------------------------------------------------------
   Race-first Home: the preview's race hero (round kicker, next-race
   card with the round's ghost track outline, boxed countdown, stat
   tiles, red CTA, league snapshot) in the app's Exo 2 / Rajdhani fonts with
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

export function HomeScreen({ upcoming, active, goPredict, onResults, onRules, displayName, userKey, onStandings }: {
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
  /* FE-08: the 1 s tick used to re-parse the ghost track path/viewBox,
     re-format the weekend range and rebuild the session list on every
     tick. All three are memoized on [upcoming] — a tick now only
     recomputes the countdown digits. */
  const sessions = useMemo(() => (upcoming ? sessionsFor(upcoming) : []), [upcoming])
  /* Hero stats + snapshot come from the app's demo leaderboard — never
     the preview's invented numbers (Momo 168 / P3 / 38). The demo user
     is Momo; the row shows the signed-in display name, as Standings
     does. Best round is the max of the demo user's per-round scores. */
  const youRank = DEMO_LEADERBOARD.find((p) => p.name === DEMO_USER_NAME)?.rank ?? '—'
  const youRounds = DEMO_H2H[DEMO_USER_NAME]?.rounds ?? []
  const bestRound = youRounds.length > 0 ? Math.max(...youRounds) : '—'
  const ghostPath = useMemo(() => (upcoming ? trackOutlinePath(upcoming.circuit) : null), [upcoming])
  const ghostViewBox = useMemo(() => (upcoming ? trackOutlineViewBox(upcoming.circuit) : '0 0 100 100'), [upcoming])
  const rangeLabel = useMemo(
    () => (upcoming ? weekendRange(upcoming.weekendStart, upcoming.weekendEnd) : null),
    [upcoming],
  )
  const kicker = !upcoming
    ? 'Season complete'
    : upcoming.round === 1
      ? 'Season opener · Round 1'
      : upcoming.round === RACES_2027.length
        ? `Season finale · Round ${upcoming.round}`
        : `Round ${upcoming.round}`
  /* ARCH-07: shared isRacePast — the 1 s countdown tick already
     refreshes `now` here, so no visibility hook is needed. */
  const now = Date.now()
  const nextIdx = sessions.findIndex((s) => new Date(`${s.date}T23:59:59Z`).getTime() >= now)
  const doneCount = RACES_2027.filter((r) => isRacePast(r, now)).length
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
            {upcoming?.sprint && <span className="inline-flex shrink-0 items-center rounded-full bg-f1red px-2 py-0.5 text-2xs font-bold tracking-[0.08em] text-on-accent">SPRINT</span>}
          </div>
          <h2 id="next-gp-heading" className="title relative mt-2">
            {upcoming ? (
              <>
                {/* Two-font lockup (user pick 2026-12-04): first word in
                    Allura, the rest in Exo 2 700 italic. */}
                <span className="lockup-script">{upcoming.shortName.split(' ')[0]}</span>{' '}
                <span className="lockup-surname">{[...upcoming.shortName.split(' ').slice(1), 'GP'].join(' ')}</span>
              </>
            ) : (
              'Season complete'
            )}
          </h2>
          {upcoming && (
            <p className="hero-meta relative mt-1">
              {upcoming.circuit} · {rangeLabel}
            </p>
          )}
          {upcoming ? (
            <div
              className={`count-boxes relative ${hot ? 'countdown-hot animate-pulse' : ''}`}
              role="timer"
              aria-label={countdown.done ? 'Race day' : `Next race in ${countdown.d} days, ${countdown.h} hours, ${countdown.m} minutes and ${countdown.s} seconds`}
            >
              {countdown.done ? (
                <span className="num flex-1 py-2 text-center text-lg2 font-black">RACE DAY</span>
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

      {/* PROD-07: these stats are demo-league numbers, not the
          signed-in user's — labelled DEMO so nobody reads them as
          their own points or rank. */}
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Your season stats — demo data">
        <div className="rounded-md border border-line bg-surface p-3 text-center">
          <div className="num num-display text-lg2 font-black leading-tight">{DEMO_USER_POINTS}</div>
          <div className="micro-label mt-1">Your pts · Demo</div>
        </div>
        <div className="rounded-md border border-line bg-surface p-3 text-center">
          <div className="num num-display text-lg2 font-black leading-tight">P{youRank}</div>
          <div className="micro-label mt-1">League · Demo</div>
        </div>
        <div className="rounded-md border border-line bg-surface p-3 text-center">
          <div className="num num-display text-lg2 font-black leading-tight">{bestRound}</div>
          <div className="micro-label mt-1">Best round · Demo</div>
        </div>
      </div>

      <button type="button" onClick={() => goPredict('race')} className="hero-cta press tap-target">
        Make your prediction
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </button>

      <section aria-labelledby="snapshot-heading">
        <div className="mb-2 flex items-baseline justify-between px-0.5">
          <h3 id="snapshot-heading" className="text-sm2 font-bold">League snapshot <span className="micro-label">· Demo data</span></h3>
          {/* UX-11: was ~43 px tall (py-3 + 13 px text), below the 48 dp
              minimum every neighbouring control meets. */}
          <button type="button" onClick={onStandings} className="press tap-target rounded px-2 py-3 text-xs2 font-bold text-f1red-text">Full standings</button>
        </div>
        <div className="carbon-panel divide-y divide-line overflow-hidden">
          {DEMO_LEADERBOARD.slice(0, 3).map((p) => {
            const isYou = p.name === DEMO_USER_NAME
            return (
              <div
                key={p.rank}
                /* UX-05: the YOU row used to wear the same red `.row-next`
                   wash as the next session — one tint, two meanings. It
                   now gets a neutral ink left border (pl-2 keeps the text
                   aligned with the other rows); the "· YOU" text is the
                   marker. Red tint is next-session only. */
                className={`flex items-center gap-2.5 py-2.5 ${isYou ? 'border-l-4 border-l-ink pl-2 pr-3' : 'px-3'}`}
              >
                <span className={`num w-[22px] shrink-0 text-center text-sm2 font-black italic ${p.rank === 1 ? 'text-gold-text' : 'text-ink'}`}>{p.rank}</span>
                <AvatarCircle name={isYou ? displayName : p.name} identityKey={isYou ? userKey : p.name} size="sm" />
                <span className="truncate text-sm font-semibold">{isYou ? `${displayName} · YOU` : p.name}</span>
                <span className="num ml-auto text-sm2 font-bold">{p.points}</span>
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
              className={`h-2 flex-1 rounded-sm ${isRacePast(r, now) ? 'bg-f1red' : r.round === upcoming?.round ? 'animate-pulse bg-f1red' : 'bg-surface-raised'}`}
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
              onResults={onResults}
              now={countdown.now}
            />
          ))}
        </ol>
        <p className="mt-2 text-xs leading-relaxed text-muted">Tap a session to make its pick; finished sessions open Results.</p>
        <button type="button" onClick={onResults} className="press tap-target mt-1 w-full text-left text-sm font-semibold text-f1red-text">
          Results · completed rounds →
        </button>
      </section>

      {/* The "How scoring works" grid lived here (audit §2) — removed:
          it duplicated the Rules screen and pushed the primary task a
          full viewport down. One quiet link row keeps it discoverable. */}
      <button type="button" onClick={onRules} className="press tap-target flex h-12 w-full items-center text-xs2 font-semibold text-muted">
        See the full rules →
      </button>
    </div>
  )
}
